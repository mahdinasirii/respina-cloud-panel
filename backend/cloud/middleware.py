import logging
from time import perf_counter
from uuid import uuid4

from django.utils.cache import patch_cache_control

logger = logging.getLogger("cloud.request")


class RequestLogMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        started = perf_counter()
        response = self.get_response(request)
        if request.path.startswith("/api/"):
            request_id = uuid4().hex
            response["X-Request-ID"] = request_id
            patch_cache_control(response, no_store=True)
            route = request.resolver_match.route if request.resolver_match else "unmatched"
            logger.info(
                "request_id=%s method=%s route=%s status=%s duration_ms=%.1f",
                request_id, request.method, route, response.status_code,
                (perf_counter() - started) * 1000,
            )
        return response
