from django.conf import settings
from django.db import models


class Customer(models.Model):
    account = models.OneToOneField(
        settings.AUTH_USER_MODEL, related_name="customer_profile",
        null=True, blank=True, on_delete=models.SET_NULL,
    )
    full_name = models.CharField(max_length=120)
    email = models.EmailField()
    phone = models.CharField(max_length=16)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-id"]
        constraints = [
            models.UniqueConstraint(models.functions.Lower("email"), name="customer_email_ci_unique"),
        ]


class CloudService(models.Model):
    class Kind(models.TextChoices):
        CLOUD_SERVER = "cloud_server", "Cloud Server"
        VPS = "vps", "VPS"
        STORAGE = "storage", "Object Storage"

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        SUSPENDED = "suspended", "Suspended"

    customer = models.ForeignKey(Customer, related_name="services", on_delete=models.PROTECT)
    name = models.CharField(max_length=100)
    service_type = models.CharField(max_length=20, choices=Kind.choices)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.ACTIVE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-id"]
        indexes = [models.Index(fields=["customer", "-id"], name="service_customer_recent_idx")]
        constraints = [
            models.CheckConstraint(condition=models.Q(status__in=["active", "suspended"]), name="service_status_valid"),
            models.CheckConstraint(condition=models.Q(service_type__in=["cloud_server", "vps", "storage"]), name="service_type_valid"),
        ]


class ServiceStatusEvent(models.Model):
    service = models.ForeignKey(CloudService, related_name="status_events", on_delete=models.PROTECT)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL)
    actor_label = models.CharField(max_length=150)
    previous_status = models.CharField(max_length=12, choices=CloudService.Status.choices)
    status = models.CharField(max_length=12, choices=CloudService.Status.choices)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-id"]
        indexes = [models.Index(fields=["service", "-id"], name="event_service_recent_idx")]


class LoginAttempt(models.Model):
    key = models.CharField(max_length=64)
    minute = models.PositiveBigIntegerField(db_index=True)
    count = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["key", "minute"], name="login_attempt_bucket")]
