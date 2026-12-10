import json

from django.contrib.auth import authenticate, login, logout
from django.db import DatabaseError, IntegrityError, connection, transaction
from django.db.models import Count, Q
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from django.views.decorators.http import require_http_methods
from rest_framework import generics, serializers
from rest_framework.decorators import api_view
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .login_limits import allow_login_attempt
from .models import CloudService, Customer, ServiceStatusEvent
from .serializers import CloudServiceSerializer, CustomerSerializer, ServiceStatusSerializer, ServiceStatusEventSerializer


def is_operator(user):
    return user.is_staff


def visible_customers(user):
    customers = Customer.objects.all()
    return customers if is_operator(user) else customers.filter(account=user)


def require_operator(user):
    if not is_operator(user):
        raise PermissionDenied("فقط اپراتور اجازه انجام این عملیات را دارد.")


def csrf_failure(request, reason=""):
    return JsonResponse({"detail": "اعتبار نشست را تازه کنید و دوباره تلاش کنید."}, status=403)


@ensure_csrf_cookie
@csrf_protect
@require_http_methods(["GET", "POST", "DELETE"])
def session(request):
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            username, password = data["username"], data["password"]
            if not all(isinstance(value, str) and 0 < len(value) <= 256 for value in (username, password)):
                raise ValueError
        except (ValueError, TypeError, KeyError, UnicodeDecodeError):
            return JsonResponse({"detail": "نام کاربری و رمز عبور معتبر وارد کنید."}, status=400)
        if not allow_login_attempt(request, username):
            result = JsonResponse({"detail": "تعداد درخواست‌های ورود زیاد است. یک دقیقه صبر کنید."}, status=429)
            result["Retry-After"] = "60"
            return result
        user = authenticate(request, username=username, password=password)
        if user is None:
            return JsonResponse({"detail": "نام کاربری یا رمز عبور اشتباه است."}, status=401)
        login(request, user)
    elif request.method == "DELETE":
        logout(request)
        return JsonResponse({"user": None, "csrf_token": get_token(request)})

    user = request.user
    identity = {"name": user.get_full_name() or user.get_username(), "operator": is_operator(user)} if user.is_authenticated else None
    return JsonResponse({"user": identity, "csrf_token": get_token(request)})


class CustomerList(generics.ListCreateAPIView):
    serializer_class = CustomerSerializer

    def get_queryset(self):
        customers = visible_customers(self.request.user)
        search = self.request.query_params.get("q", "").strip()
        if len(search) > 120:
            raise serializers.ValidationError({"q": "عبارت جستجو طولانی است."})
        if search:
            customers = customers.filter(
                Q(full_name__icontains=search) | Q(email__icontains=search) | Q(phone__contains=search)
            )
        return customers

    def create(self, request, *args, **kwargs):
        require_operator(request.user)
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        try:
            with transaction.atomic():
                serializer.save()
        except IntegrityError:
            if Customer.objects.filter(email__iexact=serializer.validated_data["email"]).exists():
                raise serializers.ValidationError({"email": "این ایمیل قبلاً ثبت شده است."}) from None
            raise


class CustomerDetail(generics.RetrieveAPIView):
    serializer_class = CustomerSerializer

    def get_queryset(self):
        return visible_customers(self.request.user)


class CustomerServices(generics.ListCreateAPIView):
    serializer_class = CloudServiceSerializer

    def customer(self):
        return get_object_or_404(visible_customers(self.request.user), pk=self.kwargs["customer_id"])

    def get_queryset(self):
        services = self.customer().services.all()
        status_value = self.request.query_params.get("status")
        service_type = self.request.query_params.get("service_type")
        if status_value:
            if status_value not in CloudService.Status.values:
                raise serializers.ValidationError({"status": "وضعیت انتخاب‌شده معتبر نیست."})
            services = services.filter(status=status_value)
        if service_type:
            if service_type not in CloudService.Kind.values:
                raise serializers.ValidationError({"service_type": "نوع سرویس معتبر نیست."})
            services = services.filter(service_type=service_type)
        return services

    def create(self, request, *args, **kwargs):
        require_operator(request.user)
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(customer=self.customer())


@api_view(["PATCH"])
def update_status(request, customer_id, service_id):
    require_operator(request.user)
    serializer = ServiceStatusSerializer(data=request.data)
    with transaction.atomic():
        service = get_object_or_404(CloudService.objects.select_for_update(), customer_id=customer_id, pk=service_id)
        serializer.is_valid(raise_exception=True)
        previous_status = service.status
        next_status = serializer.validated_data["status"]
        if previous_status != next_status:
            service.status = next_status
            service.save(update_fields=["status"])
            ServiceStatusEvent.objects.create(
                service=service, actor=request.user, actor_label=request.user.get_username(),
                previous_status=previous_status, status=next_status,
            )
    return Response(CloudServiceSerializer(service).data)


class ServiceStatusHistory(generics.ListAPIView):
    serializer_class = ServiceStatusEventSerializer

    def get_queryset(self):
        require_operator(self.request.user)
        service = get_object_or_404(
            CloudService, customer_id=self.kwargs["customer_id"], pk=self.kwargs["service_id"],
        )
        return service.status_events.all()


@api_view(["GET"])
def summary(request):
    customers = visible_customers(request.user)
    services = CloudService.objects.filter(customer__in=customers)
    counts = services.aggregate(
        services=Count("id"),
        active=Count("id", filter=Q(status=CloudService.Status.ACTIVE)),
        suspended=Count("id", filter=Q(status=CloudService.Status.SUSPENDED)),
    )
    return Response({"customers": customers.count(), **counts})


@require_http_methods(["GET"])
def ready(request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
    except DatabaseError:
        return JsonResponse({"status": "unavailable"}, status=503)
    return JsonResponse({"status": "ready"})
