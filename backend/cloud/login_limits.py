from ipaddress import ip_address
from time import time

from django.conf import settings
from django.utils.crypto import salted_hmac
from django.db.models import F

from .models import LoginAttempt


def client_address(request):
    if settings.PRODUCTION:
        # The production backend is private. The edge proxy replaces incoming forwarding headers.
        address = request.META.get("HTTP_X_FORWARDED_FOR", "").split(",")[-1].strip()
    else:
        address = request.META.get("REMOTE_ADDR", "")
    try:
        return str(ip_address(address))
    except ValueError:
        return "unknown"


def consume(scope, minute, limit):
    key = salted_hmac("login-attempts", scope, algorithm="sha256").hexdigest()
    bucket, _ = LoginAttempt.objects.get_or_create(key=key, minute=minute)
    return bool(LoginAttempt.objects.filter(pk=bucket.pk, count__lt=limit).update(count=F("count") + 1))


def allow_login_attempt(request, username):
    minute = int(time() // 60)
    address = client_address(request)
    return consume(f"client:{address}", minute, 30) and consume(
        f"account:{address}:{username.casefold()}", minute, 8,
    )
