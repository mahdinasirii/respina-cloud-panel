# Respina Cloud Panel

پنل مدیریت مشتریان و سرویس‌های ابری. اپراتور می‌تواند مشتری و سرویس ثبت کند، سرویس‌های هر پرونده را ببیند و وضعیت آن‌ها را تغییر دهد. حساب مشتری به اطلاعات و سرویس‌های پرونده خودش دسترسی خواندن دارد.

## راه‌اندازی

Docker با افزونه Compose و PowerShell لازم است. روی ویندوز، Docker Desktop را در حالت Linux containers اجرا کنید. دریافت ایمیج‌ها و نصب وابستگی‌ها در اولین راه‌اندازی به اینترنت نیاز دارد.

از ریشه مخزن یا پوشه استخراج‌شده اجرا کنید.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Start-Local.ps1
```

روی Linux و macOS با PowerShell 7 از فرمان `pwsh -File ./scripts/Start-Local.ps1` استفاده کنید.

آدرس پیش‌فرض پنل [http://127.0.0.1:8080](http://127.0.0.1:8080) است. اسکریپت در اولین اجرا مقادیر تصادفی را در فایل محلی `.env` تولید می‌کند، migration را انجام می‌دهد و داده‌های نمونه را می‌سازد. اجرای دوباره اطلاعات فعلی را حفظ می‌کند.

| حساب دمو | نام کاربری | دسترسی |
| --- | --- | --- |
| اپراتور | `demo-operator` | ثبت مشتری و سرویس، مشاهده همه پرونده‌ها و تغییر وضعیت |
| مشتری | `demo-customer` | مشاهده پرونده نمونه آرمان رضایی و سرویس‌های آن |

رمز مشترک این دو حساب آزمایشی از مقدار محلی `DEMO_PASSWORD` خوانده می‌شود.

```powershell
((Select-String -Path .env -Pattern '^DEMO_PASSWORD=').Line -split '=', 2)[1]
```

در صورت اشغال پورت پیش‌فرض، مقدار `PANEL_PORT` را در فایل محلی `.env` تغییر دهید و فرمان راه‌اندازی را دوباره اجرا کنید.

## سناریوی ارزیابی

1. با حساب اپراتور وارد شوید. یک مشتری را در فهرست پیدا کنید یا مشتری تازه‌ای بسازید.
2. در پرونده مشتری، یک سرویس جدید ثبت و وضعیت آن را به «تعلیق‌شده» تغییر دهید.
3. «نمای PHP» همان پرونده را باز و سرویس را فعال کنید. تغییر در پنل React نیز قابل مشاهده است.
4. با حساب مشتری وارد شوید و دسترسی محدود به پرونده و سرویس‌های همان حساب را بررسی کنید.

### سرویس Go

سرویس Go در شبکه داخلی Compose اجرا می‌شود. درخواست اول سلامت فرایند را بررسی می‌کند. درخواست دوم وضعیت مدیریتی سرویس ثبت‌شده در PostgreSQL را می‌خواند. مقدار `1` را در صورت نیاز با شناسه‌ای که در پنل می‌بینید جایگزین کنید.

```powershell
docker compose exec -T health wget -qO- http://127.0.0.1:8081/health
$ServiceId = 1
docker compose exec -T health wget -qO- "http://127.0.0.1:8081/health?service_id=$ServiceId"
```

## بررسی و تست

پس از راه‌اندازی، تست HTTP را از ریشه پروژه اجرا کنید. تست وضعیت سرویس را پس از بررسی به مقدار اولیه برمی‌گرداند.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Test-Local.ps1
```

روی Linux و macOS از `pwsh -File ./scripts/Test-Local.ps1` استفاده کنید. [گزارش تطبیق با بریف، نتایج تست و دستورهای اجرای مجدد](docs/VERIFICATION.md) در دسترس است.

## اجزای پروژه

- `backend/` — مدل‌ها، migration و REST API با Django
- `frontend/` — پنل واکنش‌گرای React و TypeScript
- `health/` — سرویس مستقل Go
- `php/` — مشاهده پرونده و مدیریت وضعیت سرویس از طریق Django
- `deploy/` و `compose.yaml` — درگاه HTTP، PostgreSQL و تعریف سرویس‌ها

جزئیات مدل داده، قرارداد API، کنترل دسترسی، پاسخ به سناریوی ۱۰۰ هزار مشتری و عیب‌یابی درخواست کند در [مستند معماری](docs/ARCHITECTURE.md) آمده است.

## توقف و بررسی لاگ

```powershell
docker compose ps
docker compose logs --tail 80 gateway backend php health
docker compose down
```

فرمان `down` داده‌های PostgreSQL را در volume نگه می‌دارد.
