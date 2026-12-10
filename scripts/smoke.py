"""Verify the running demo through the HTTP gateway and the internal Go endpoint."""
import json
import os
import re
from http.cookiejar import CookieJar
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import HTTPCookieProcessor, Request, build_opener, urlopen

GATEWAY = os.getenv("RESPINA_SMOKE_GATEWAY", "http://gateway")
HOST = os.getenv("RESPINA_SMOKE_HOST", "localhost")
ORIGIN = "http://" + HOST
HEALTH = os.getenv("RESPINA_SMOKE_HEALTH", "http://health:8081")
DEMO_PASSWORDS = {
    "demo-operator": os.getenv("DEMO_OPERATOR_PASSWORD") or os.getenv("DEMO_PASSWORD"),
    "demo-customer": os.getenv("DEMO_CUSTOMER_PASSWORD") or os.getenv("DEMO_PASSWORD"),
}


def check(condition, description):
    if not condition:
        raise SystemExit("FAILED: " + description)
    print("PASS: " + description, flush=True)


class Browser:
    def __init__(self):
        self.opener = build_opener(HTTPCookieProcessor(CookieJar()))
        self.csrf = ""

    def request(self, path, method="GET", data=None, *, form=False, expected=200):
        headers = {"Host": HOST, "Origin": ORIGIN, "X-CSRFToken": self.csrf}
        body = None
        if data is not None:
            headers["Content-Type"] = "application/x-www-form-urlencoded" if form else "application/json"
            body = (urlencode(data) if form else json.dumps(data)).encode()
        request = Request(GATEWAY + path, data=body, headers=headers, method=method)
        try:
            response = self.opener.open(request, timeout=8)
        except HTTPError as error:
            response = error
        with response:
            check(response.code == expected, f"{method} {path} -> {expected} (actual {response.code})")
            if response.headers.get_content_type() == "application/json":
                return json.load(response)
            return response.read().decode("utf-8")

    def login(self, username):
        self.csrf = self.request("/api/session/")["csrf_token"]
        session = self.request("/api/session/", "POST", {"username": username, "password": DEMO_PASSWORDS[username]})
        self.csrf = session["csrf_token"]
        return session["user"]


def health(path, expected=200):
    try:
        response = urlopen(HEALTH + path, timeout=5)
    except HTTPError as error:
        response = error
    with response:
        check(response.code == expected, f"Go {path} -> {expected}")
        return json.load(response)


def main():
    check(all(DEMO_PASSWORDS.values()), "demo credentials configured")
    if DEMO_PASSWORDS["demo-operator"] != DEMO_PASSWORDS["demo-customer"]:
        stranger = Browser()
        stranger.csrf = stranger.request("/api/session/")["csrf_token"]
        stranger.request("/api/session/", "POST", {
            "username": "demo-operator", "password": DEMO_PASSWORDS["demo-customer"],
        }, expected=401)
        print("PASS: customer password rejected for operator account", flush=True)
    operator = Browser()
    check(operator.login("demo-operator")["operator"], "operator session")
    check(isinstance(operator.request("/api/summary/")["active"], int), "summary returns service counts")
    own = operator.request("/api/customers/?q=arman%40example.test")["results"][0]
    foreign = operator.request("/api/customers/?q=negar%40example.test")["results"][0]
    own_root = f"/api/customers/{own['id']}/services/"
    item = operator.request(own_root)["results"][0]
    service_id, original = item["id"], item["status"]
    alternate = "active" if original == "suspended" else "suspended"
    service_url = f"{own_root}{service_id}/status/"
    legacy_url = f"/legacy/?customer_id={own['id']}"
    health_url = f"/health?service_id={service_id}"

    check(health("/health") == {"status": "healthy"}, "Go process liveness JSON")
    check(health(health_url)["service_status"] == original, "Go reads the original database status")
    health("/health?service_id=invalid", 400)
    health("/health?service_id=9223372036854775807", 404)
    operator.request("/legacy/?customer_id=bad", expected=400)
    operator.request(f"/api/customers/{foreign['id']}/services/{service_id}/status/", "PATCH", {"status": alternate}, expected=404)

    try:
        operator.request(service_url, "PATCH", {"status": alternate})
        check(health(health_url)["service_status"] == alternate, "Go sees the Django update")
        legacy = operator.request(legacy_url)
        form_csrf = re.search(r'name="csrf" value="([A-Za-z0-9]{64})"', legacy)
        check(form_csrf is not None, "PHP renders an operator form protected by CSRF")
        bad = {"csrf": "a" * 64, "service_id": service_id, "status": original}
        operator.request(legacy_url, "POST", bad, form=True, expected=403)
        check(health(health_url)["service_status"] == alternate, "rejected PHP request leaves database unchanged")
        valid = dict(bad, csrf=form_csrf.group(1))
        operator.request(legacy_url, "POST", valid, form=True)
        check(health(health_url)["service_status"] == original, "Go sees the PHP update")
    finally:
        operator.request(service_url, "PATCH", {"status": original})

    customer = Browser()
    check(not customer.login("demo-customer")["operator"], "customer read-only session")
    check(customer.request("/api/customers/")["count"] == 1, "one visible customer")
    customer.request(f"/api/customers/{foreign['id']}/", expected=404)
    customer.request(f"/legacy/?customer_id={foreign['id']}", expected=404)
    check('name="service_id"' not in customer.request(legacy_url), "PHP shows no write action to a customer")
    customer.request(service_url, "PATCH", {"status": alternate}, expected=403)
    customer.request(legacy_url, "POST", valid, form=True, expected=403)
    print("PASS: gateway, Django, PHP, Go and data isolation", flush=True)


if __name__ == "__main__":
    main()
