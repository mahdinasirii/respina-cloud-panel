import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from cloud.models import CloudService, Customer

DEMO_CUSTOMERS = [
    ("آرمان رضایی", "arman", "Cloud Server Tehran"),
    ("نگار احمدی", "negar", "VPS Analytics"),
    ("سارا کریمی", "sara", "Object Storage"),
    ("پویا حسینی", "pouya", "Cloud Server Stage"),
    ("الهام محمدی", "elham", "VPS Commerce"),
    ("بردیا سلیمانی", "bardia", "Object Storage Archive"),
]


class Command(BaseCommand):
    help = "Create fake customers and two demo accounts without resetting existing demo data."

    @transaction.atomic
    def handle(self, *args, **options):
        legacy_password = os.getenv("DEMO_PASSWORD")
        operator_password = os.getenv("DEMO_OPERATOR_PASSWORD") or legacy_password
        customer_password = os.getenv("DEMO_CUSTOMER_PASSWORD") or legacy_password
        if not operator_password or not customer_password:
            raise CommandError("Initialize both demo credentials before creating demo data.")
        accounts = get_user_model().objects
        for username, name, staff, password in (
            ("demo-operator", "اپراتور دمو", True, operator_password),
            ("demo-customer", "آرمان رضایی", False, customer_password),
        ):
            if not accounts.filter(username=username).exists():
                accounts.create_user(username=username, first_name=name, is_staff=staff, password=password)

        account = accounts.get(username="demo-customer")
        for index, (name, alias, service_name) in enumerate(DEMO_CUSTOMERS):
            customer, created = Customer.objects.get_or_create(
                email=f"{alias}@example.test",
                defaults={"full_name": name, "phone": f"090100000{index:02}", "account": account if index == 0 else None},
            )
            if created:
                CloudService.objects.create(
                    customer=customer, name=service_name,
                    service_type=CloudService.Kind.values[index % 3],
                    status=CloudService.Status.SUSPENDED if index % 3 == 1 else CloudService.Status.ACTIVE,
                )
                if index == 0:
                    CloudService.objects.create(customer=customer, name="VPS Backup", service_type=CloudService.Kind.VPS)
        self.stdout.write(self.style.SUCCESS("Demo dataset is available."))
