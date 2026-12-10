import sys
from getpass import getpass

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import IntegrityError, transaction

from cloud.models import Customer


class Command(BaseCommand):
    help = "Create a named operator or attach a new login to an existing customer."

    def add_arguments(self, parser):
        parser.add_argument("--role", choices=["operator", "customer"], default="operator")
        parser.add_argument("--customer-id", type=int)

    def handle(self, *args, **options):
        operator = options["role"] == "operator"
        customer_id = options["customer_id"]
        if operator and customer_id is not None:
            raise CommandError("--customer-id is only used with --role customer.")
        if not operator and not customer_id:
            raise CommandError("Pass --customer-id for the customer role.")
        if not sys.stdin.isatty():
            raise CommandError("Run this command in an interactive terminal, without -T.")

        users = get_user_model().objects
        username = input("Username: ").strip()
        user = users.model(username=username, is_staff=operator)
        try:
            user._meta.get_field("username").clean(username, user)
        except ValidationError as error:
            raise CommandError("; ".join(error.messages)) from error
        if users.filter(username=username).exists():
            raise CommandError("That username already exists.")

        password = getpass("Password: ")
        if password != getpass("Confirm password: "):
            raise CommandError("Passwords did not match.")
        try:
            validate_password(password, user=user)
        except ValidationError as error:
            raise CommandError("; ".join(error.messages)) from error

        try:
            with transaction.atomic():
                customer = None
                if not operator:
                    customer = Customer.objects.select_for_update().filter(pk=customer_id).first()
                    if customer is None or customer.account_id is not None:
                        raise CommandError("Choose an existing customer without a linked login.")
                user.set_password(password)
                user.save()
                if customer is not None:
                    customer.account = user
                    customer.save(update_fields=["account"])
        except IntegrityError as error:
            raise CommandError("The username or linked account is already in use.") from error
        self.stdout.write(self.style.SUCCESS(f"Created {options['role']} account: {username}"))
