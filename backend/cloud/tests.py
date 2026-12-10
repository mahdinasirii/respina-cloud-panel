from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.test import Client
from rest_framework.test import APITestCase

from .models import CloudService, Customer


class PanelTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        users = get_user_model().objects
        cls.operator = users.create_user("operator", is_staff=True, password="demo-test-only")
        cls.owner = users.create_user("owner", password="demo-test-only")
        cls.other = users.create_user("other", password="demo-test-only")
        cls.customer = Customer.objects.create(account=cls.owner, full_name="آرمان رضایی", email="one@example.test", phone="09120000001")
        cls.foreign_customer = Customer.objects.create(account=cls.other, full_name="نگار احمدی", email="two@example.test", phone="09120000002")
        cls.service = CloudService.objects.create(customer=cls.customer, name="VPS Tehran", service_type="vps")
        cls.foreign_service = CloudService.objects.create(customer=cls.foreign_customer, name="Storage backup", service_type="storage")
        cls.base = "/api/customers/"
        cls.services = f"{cls.base}{cls.customer.id}/services/"
        cls.status_url = f"{cls.services}{cls.service.id}/status/"

    def test_anonymous_is_denied(self):
        self.assertEqual(self.client.get(self.base).status_code, 403)
        self.assertEqual(self.client.patch(self.status_url, {"status": "suspended"}).status_code, 403)

    def test_customer_scope_in_list_detail_services_and_metrics(self):
        self.client.force_login(self.owner)
        listing = self.client.get(self.base).json()
        self.assertEqual([row["id"] for row in listing["results"]], [self.customer.id])
        self.assertEqual(self.client.get(f"{self.base}{self.customer.id}/").status_code, 200)
        self.assertEqual(self.client.get(f"{self.base}{self.foreign_customer.id}/").status_code, 404)
        self.assertEqual(self.client.get(f"{self.base}{self.foreign_customer.id}/services/").status_code, 404)
        self.assertEqual([s["id"] for s in self.client.get(self.services).json()["results"]], [self.service.id])
        self.assertEqual(self.client.get("/api/summary/").json(), {"customers": 1, "services": 1, "active": 1, "suspended": 0})

    def test_customer_cannot_create_or_change_status(self):
        self.client.force_login(self.owner)
        self.assertEqual(self.client.post(self.base, {}).status_code, 403)
        self.assertEqual(self.client.post(self.services, {"name": "New", "service_type": "vps"}).status_code, 403)
        self.assertEqual(self.client.patch(self.status_url, {"status": "suspended"}).status_code, 403)
        self.service.refresh_from_db()
        self.assertEqual(self.service.status, "active")

    def test_operator_validates_and_normalizes_customer(self):
        self.client.force_login(self.operator)
        invalid = self.client.post(self.base, {"full_name": "Client", "email": "bad", "phone": "hello"})
        self.assertEqual(invalid.status_code, 400)
        self.assertIn("email", invalid.json())
        self.assertIn("phone", invalid.json())
        duplicate = self.client.post(self.base, {"full_name": "Duplicate", "email": "ONE@example.test", "phone": "09123334444"})
        self.assertEqual(duplicate.status_code, 400)
        created = self.client.post(self.base, {"full_name": "Client", "email": "NEW@example.test", "phone": "۰۹۱۲ ۳۳۳۴۴۴۴", "account": self.owner.id})
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.json()["phone"], "09123334444")
        self.assertEqual(created.json()["email"], "new@example.test")
        self.assertIsNone(Customer.objects.get(pk=created.json()["id"]).account_id)

    def test_operator_creates_and_updates_service_with_parent_constraint(self):
        self.client.force_login(self.operator)
        self.assertEqual(self.client.post(self.services, {"name": "Test", "service_type": "unknown"}).status_code, 400)
        created = self.client.post(self.services, {"name": "New", "service_type": "vps", "customer": self.foreign_customer.id, "status": "suspended"})
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.json()["customer"], self.customer.id)
        self.assertEqual(created.json()["status"], "active")
        self.assertEqual(self.client.patch(f"{self.services}{self.foreign_service.id}/status/", {"status": "suspended"}).status_code, 404)
        self.assertEqual(self.client.patch(self.status_url, {"status": "invalid"}).status_code, 400)
        for expected in ["suspended", "suspended", "active"]:
            response = self.client.patch(self.status_url, {"status": expected, "name": "Ignored"})
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["status"], expected)
            self.assertEqual(response.json()["name"], "VPS Tehran")

    def test_audit_records_actor_and_deduplicates_no_change(self):
        url = f"{self.services}{self.service.id}/history/"
        self.client.force_login(self.operator)
        self.assertEqual(self.client.get(url).json()["count"], 0)
        for _ in range(2):
            self.assertEqual(self.client.patch(self.status_url, {"status": "suspended"}).status_code, 200)
        entry, = self.client.get(url).json()["results"]
        self.assertEqual((entry["previous_status"], entry["status"], entry["actor_label"]), ("active", "suspended", "operator"))
        self.client.force_login(self.owner)
        self.assertEqual(self.client.get(url).status_code, 403)

    def test_repeated_login_attempts_are_limited(self):
        from unittest.mock import patch

        with patch("cloud.views.authenticate", return_value=None), patch("cloud.login_limits.time", return_value=120):
            for _ in range(8):
                result = self.client.post("/api/session/", {"username": "operator", "password": "invalid"}, format="json")
                self.assertEqual(result.status_code, 401)
            result = self.client.post("/api/session/", {"username": "operator", "password": "invalid"}, format="json")
            self.assertEqual(result.status_code, 429)
            self.assertEqual(result["Retry-After"], "60")

    def test_search_pagination_and_combined_filters(self):
        self.client.force_login(self.operator)
        self.assertEqual(self.client.get(self.base, {"q": "ONE@example.test"}).json()["count"], 1)
        page = self.client.get(self.base, {"page_size": 1}).json()
        self.assertEqual(page["count"], 2)
        self.assertEqual(len(page["results"]), 1)
        self.assertIsNotNone(page["next"])
        self.assertEqual(self.client.get(self.services, {"status": "invalid"}).status_code, 400)
        self.assertEqual(self.client.get(self.services, {"service_type": "invalid"}).status_code, 400)
        self.assertEqual(self.client.get(self.services, {"status": "suspended", "service_type": "vps"}).json()["count"], 0)
        self.assertEqual(self.client.get(self.services, {"status": "active", "service_type": "vps"}).json()["count"], 1)

    def test_database_constraints_apply_without_serializers(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            CloudService.objects.filter(id=self.service.id).update(status="unknown")
        with self.assertRaises(IntegrityError), transaction.atomic():
            Customer.objects.create(full_name="Duplicate", email="ONE@example.test", phone="09120000003")

    def test_login_csrf_then_status_csrf_and_logout(self):
        client = Client(enforce_csrf_checks=True)
        payload = {"username": "operator", "password": "demo-test-only"}
        self.assertEqual(client.post("/api/session/", payload, content_type="application/json").status_code, 403)
        csrf = client.get("/api/session/").json()["csrf_token"]
        login = client.post("/api/session/", payload, content_type="application/json", HTTP_X_CSRFTOKEN=csrf)
        self.assertEqual(login.status_code, 200)
        csrf = login.json()["csrf_token"]
        self.assertEqual(client.patch(self.status_url, {"status": "suspended"}, content_type="application/json").status_code, 403)
        self.assertEqual(client.patch(self.status_url, {"status": "suspended"}, content_type="application/json", HTTP_X_CSRFTOKEN=csrf).status_code, 200)
        self.assertEqual(client.delete("/api/session/", HTTP_X_CSRFTOKEN=csrf).status_code, 200)
        self.assertEqual(client.get(self.base).status_code, 403)
