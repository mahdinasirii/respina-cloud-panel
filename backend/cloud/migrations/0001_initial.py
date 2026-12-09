from django.conf import settings
from django.db import migrations, models
from django.db.models import functions
from django.db.models.deletion import PROTECT, SET_NULL


class Migration(migrations.Migration):
    initial = True
    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL)]

    operations = [
        migrations.CreateModel(
            name="Customer",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("account", models.OneToOneField(blank=True, null=True, on_delete=SET_NULL, related_name="customer_profile", to=settings.AUTH_USER_MODEL)),
                ("full_name", models.CharField(max_length=120)),
                ("email", models.EmailField(max_length=254)),
                ("phone", models.CharField(max_length=16)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
            ],
            options={
                "ordering": ["-id"],
                "constraints": [models.UniqueConstraint(functions.Lower("email"), name="customer_email_ci_unique")],
            },
        ),
        migrations.CreateModel(
            name="CloudService",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("customer", models.ForeignKey(on_delete=PROTECT, related_name="services", to="cloud.customer")),
                ("name", models.CharField(max_length=100)),
                ("service_type", models.CharField(choices=[("cloud_server", "Cloud Server"), ("vps", "VPS"), ("storage", "Object Storage")], max_length=20)),
                ("status", models.CharField(choices=[("active", "Active"), ("suspended", "Suspended")], default="active", max_length=12)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={
                "ordering": ["-id"],
                "indexes": [models.Index(fields=["customer", "-id"], name="service_customer_recent_idx")],
                "constraints": [
                    models.CheckConstraint(condition=models.Q(status__in=["active", "suspended"]), name="service_status_valid"),
                    models.CheckConstraint(condition=models.Q(service_type__in=["cloud_server", "vps", "storage"]), name="service_type_valid"),
                ],
            },
        ),
    ]
