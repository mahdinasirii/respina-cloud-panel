from time import time

from django.contrib.sessions.models import Session
from django.core.management.base import BaseCommand
from django.utils import timezone

from cloud.models import LoginAttempt


class Command(BaseCommand):
    help = "Remove expired sessions and login throttle buckets older than 24 hours."

    def handle(self, *args, **options):
        sessions, _ = Session.objects.filter(expire_date__lt=timezone.now()).delete()
        buckets, _ = LoginAttempt.objects.filter(minute__lt=int(time() // 60) - 1440).delete()
        self.stdout.write(f"Removed {sessions} expired sessions and {buckets} throttle buckets.")
