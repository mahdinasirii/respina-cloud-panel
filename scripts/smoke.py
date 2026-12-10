"""Verify the running demo through the HTTP gateway and the internal Go endpoint."""
import json
import os
import re
from contextlib import contextmanager
from secrets import token_hex, token_urlsafe
from http.cookiejar import CookieJar
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit
from urllib.request import HTTPCookieProcessor, Request, build_opener, urlopen

GATEWAY = os.getenv("RESPINA_SMOKE_GATEWAY", "http://gateway")
HOST = os.getenv("RESPINA_SMOKE_HOST", "localhost")
ORIGIN = urlsplit(GATEWAY).scheme + "://" + HOST
HEALTH = os.getenv("RESPINA_SMOKE_HEALTH", "http://health:8081")



def check(condition, description):
    if not condition:
        raise SystemExit("FAILED: " + description)
    print("PASS: " + description, flush=True)


class Browser:
    def __init__(self):
        self.opener = build_opener(HTTPCookieProcessor(CookieJar()))
        self.csrf = ""

    def request(self, path, method="GET", data=None, *, form=False, expected=200):
        headers = {"Host": HOST, "Origin": ORIGIN, "X-CSRFToken": self.csrf}
        body = None
        if data is not None:
            headers["Content-Type"] = "application/x-www-form-urlencoded" if form else "application/json"
            body = (urlencode(data) if form else json.dumps(data)).encode()
        request = Request(GATEWAY + path, data=body, headers=headers, method=method)
        try:
            response = self.opener.open(request, timeout=8)
        except HTTPError as error:
            response = error
        with response:
            check(response.code == expected, f"{method} {path} -> {expected} (actual {response.code})")
            if response.headers.get_content_type() == "application/json":
                return json.load(response)
            return response.read().decode("utf-8")

    def login(self, username, password):
        self.csrf = self.request("/api/session/")["csrf_token"]
        session = self.request("/api/session/", "POST", {"username": username, "password": password})
        self.csrf = session["csrf_token"]
        return session["user"]


def health(path, expected=200):
    try:
        response = urlopen(HEALTH + path, timeout=5)
    except HTTPError as error:
        response = error
    with response:
        check(response.code == expected, f"Go {path} -> {expected}")
        return json.load(response)


@contextmanager
def review_fixture():
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    import django
    django.setup()

    from django.contrib.auth import get_user_model
    from django.db import transaction
    from cloud.models import CloudService, Customer, ServiceStatusEvent

    token = token_hex(8)
    operator_pass = token_urlsafe(28)
    customer_pass = token_urlsafe(28)
    users = get_user_model().objects
    with transaction.atomic():
        operator = users.create_user(f"review-operator-{token}", password=operator_pass, is_staff=True)
        customer = users.create_user(f"review-customer-{token}", password=customer_pass)
        own = Customer.objects.create(full_name="Review Customer", email=f"own-{token}@example.test", phone="09120000000", account=customer)
        foreign = Customer.objects.create(full_name="Other Customer", email=f"other-{token}@example.test", phone="09120000001")
        CloudService.objects.create(customer=own, name="Review VPS", service_type="vps")
    try:
        yield operator.username, operator_pass, customer.username, customer_pass, own.email, foreign.email
    finally:
        with transaction.atomic():
            ServiceStatusEvent.objects.filter(service__customer_id=own.id).delete()
            CloudService.objects.filter(customer_id__in=[own.id, foreign.id]).delete()
            Customer.objects.filter(pk__in=[own.id, foreign.id]).delete()
            users.filter(pk__in=[operator.id, customer.id]).delete()


def verify(operator_name, operator_pass, customer_name, customer_pass, own_email, foreign_email):
    stranger = Browser()
    stranger.csrf = stranger.request("/api/session/")["csrf_token"]
    stranger.request("/api/session/", "POST", {
        "username": operator_name, "password": customer_pass,
    }, expected=401)
    print("PASS: customer credentials cannot authenticate the operator", flush=True)
    operator = Browser()
    check(operator.login(operator_name, operator_pass)["operator"], "operator session")
    check(isinstance(operator.request("/api/summary/")["active"], int), "summary returns service counts")
    own = operator.request("/api/customers/?" + urlencode({"q": own_email}))["results"][0]
    foreign = operator.request("/api/customers/?" + urlencode({"q": foreign_email}))["results"][0]
    own_root = f"/api/customers/{own['id']}/services/"
    item = operator.request(own_root)["results"][0]
    service_id, original = item["id"], item["status"]
    alternate = "active" if original == "suspended" else "suspended"
    service_url = f"{own_root}{service_id}/status/"
    history_url = f"{own_root}{service_id}/history/"
    legacy_url = f"/legacy/?customer_id={own['id']}"
    health_url = f"/health?service_id={service_id}"

    check(health("/health") == {"status": "healthy"}, "Go process liveness JSON")
    check(health(health_url)["service_status"] == original, "Go reads the original database status")
    health("/health?service_id=invalid", 400)
    health("/health?service_id=9223372036854775807", 404)
    operator.request("/legacy/?customer_id=bad", expected=400)
    operator.request(f"/api/customers/{foreign['id']}/services/{service_id}/status/", "PATCH", {"status": alternate}, expected=404)

    try:
        operator.request(service_url, "PATCH", {"status": alternate})
        check(health(health_url)["service_status"] == alternate, "Go sees the Django update")
        legacy = operator.request(legacy_url)
        form_csrf = re.search(r'name="csrf" value="([A-Za-z0-9]{64})"', legacy)
        check(form_csrf is not None, "PHP renders an operator form protected by CSRF")
        bad = {"csrf": "a" * 64, "service_id": service_id, "status": original}
        operator.request(legacy_url, "POST", bad, form=True, expected=403)
        check(health(health_url)["service_status"] == alternate, "rejected PHP request leaves database unchanged")
        valid = dict(bad, csrf=form_csrf.group(1))
        operator.request(legacy_url, "POST", valid, form=True)
        check(health(health_url)["service_status"] == original, "Go sees the PHP update")
        operator.request(service_url, "PATCH", {"status": original})
        events = operator.request(history_url)["results"]
        check([event["status"] for event in events] == [original, alternate], "Django and PHP share one audit history; repeated writes are ignored")
    finally:
        operator.request(service_url, "PATCH", {"status": original})

    customer = Browser()
    check(not customer.login(customer_name, customer_pass)["operator"], "customer read-only session")
    check(customer.request("/api/customers/")["count"] == 1, "one visible customer")
    customer.request(f"/api/customers/{foreign['id']}/", expected=404)
    customer.request(f"/legacy/?customer_id={foreign['id']}", expected=404)
    check('name="service_id"' not in customer.request(legacy_url), "PHP shows no write action to a customer")
    customer.request(history_url, expected=403)
    customer.request(service_url, "PATCH", {"status": alternate}, expected=403)
    customer.request(legacy_url, "POST", valid, form=True, expected=403)
    print("PASS: gateway, Django, PHP, Go and data isolation", flush=True)


if __name__ == "__main__":
    with review_fixture() as fixture:
        verify(*fixture)
