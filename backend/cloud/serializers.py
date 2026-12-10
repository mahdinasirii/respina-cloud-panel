import re

from rest_framework import serializers

from .models import CloudService, Customer, ServiceStatusEvent

DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")


class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = ["id", "full_name", "email", "phone", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_email(self, value):
        email = value.lower()
        if Customer.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("این ایمیل قبلاً ثبت شده است.")
        return email

    def validate_phone(self, value):
        phone = re.sub(r"[ \-()]", "", value.translate(DIGITS))
        if not re.fullmatch(r"\+?[0-9]{7,15}", phone):
            raise serializers.ValidationError("شماره تماس باید بین ۷ تا ۱۵ رقم داشته باشد.")
        return phone

    phone = serializers.CharField(max_length=32)


class CloudServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = CloudService
        fields = ["id", "customer", "name", "service_type", "status", "created_at"]
        read_only_fields = ["id", "customer", "status", "created_at"]


class ServiceStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=CloudService.Status.choices)


class ServiceStatusEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceStatusEvent
        fields = ["id", "previous_status", "status", "actor_label", "created_at"]
        read_only_fields = fields
