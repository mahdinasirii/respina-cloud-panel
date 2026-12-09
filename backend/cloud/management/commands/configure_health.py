from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction


class Command(BaseCommand):
    help = "Expose only service ID and status to the internal Go reader."

    @transaction.atomic
    def handle(self, *args, **options):
        if connection.vendor != "postgresql":
            raise CommandError("Health setup requires PostgreSQL.")
        with connection.cursor() as cursor:
            cursor.execute("CREATE OR REPLACE VIEW health_service_status AS SELECT id, status FROM cloud_cloudservice")
            cursor.execute("GRANT SELECT ON health_service_status TO health_reader")
