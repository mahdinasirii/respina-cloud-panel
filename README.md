# Respina Cloud Panel

پنل عملیات شرکت برای مدیریت مشتریان و سرویس‌های ابری. اپراتور می‌تواند مشتری و سرویس ثبت کند، سرویس‌های هر پرونده را ببیند و وضعیت آن‌ها را تغییر دهد. حساب مشتری به اطلاعات و سرویس‌های پرونده خودش دسترسی خواندن دارد.

## راه‌اندازی و ورود

**۱. اجرای محیط بررسی.** Docker Desktop را در حالت Linux containers باز کنید. از ریشه پروژه در PowerShell دستور زیر را بزنید. دریافت ایمیج‌ها و وابستگی‌ها در اولین اجرا به اینترنت نیاز دارد.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Start-Local.ps1
```

روی Linux و macOS با Docker Compose و PowerShell 7 از `pwsh -File ./scripts/Start-Local.ps1` استفاده کنید.

**۲. ساخت حساب اپراتور.** در همان PowerShell این دستور را اجرا کنید و نام کاربری و رمز انتخابی خودتان را وارد کنید. هنگام تایپ رمز، ترمینال کاراکتری نشان نمی‌دهد.

```powershell
docker compose exec backend python manage.py provision_account --role operator
```

**۳. ورود.** [پنل محلی](http://127.0.0.1:8080) را باز کنید و با همان حساب وارد شوید. برای آزمون دسترسی محدود پس از ثبت اولین مشتری، از [راهنمای ساخت و اتصال حساب مشتری](docs/ACCESS.md) استفاده کنید.

پورت پیش‌فرض در `PANEL_PORT` در فایل محلی `.env` تنظیم می‌شود. اگر پورت را تغییر دادید، اسکریپت راه‌اندازی را دوباره اجرا کنید.

## سناریوی ارزیابی

1. با حساب اپراتور وارد شوید. صفحه «نمای کلی» مشتریان اخیر و وضعیت سرویس‌ها را نشان می‌دهد. گزینه «مشتریان» در منوی کناری، فهرست قابل جست‌وجو را باز می‌کند.
2. در پرونده مشتری، یک سرویس جدید ثبت و وضعیت آن را به «تعلیق‌شده» تغییر دهید.
3. با حساب اپراتور «نمای PHP» همان پرونده را باز و سرویس را فعال کنید. تغییر در پنل React نیز قابل مشاهده است.
4. یک حساب خواندنی مشتری طبق راهنمای دسترسی بسازید و در پنجره جداگانه بررسی‌اش کنید.

### سرویس Go

سرویس Go در شبکه داخلی Compose اجرا می‌شود. درخواست اول سلامت فرایند را بررسی می‌کند. درخواست دوم وضعیت مدیریتی سرویس ثبت‌شده در PostgreSQL را می‌خواند. مقدار `1` را در صورت نیاز با شناسه‌ای که در پنل می‌بینید جایگزین کنید.

```powershell
docker compose exec -T health wget -qO- http://127.0.0.1:8081/health
$ServiceId = 1
docker compose exec -T health wget -qO- "http://127.0.0.1:8081/health?service_id=$ServiceId"
```

## بررسی و تست

پس از راه‌اندازی، تست HTTP را از ریشه پروژه اجرا کنید. تست از حساب‌ها و رکوردهای موقت خودش استفاده می‌کند و بعد از بررسی آن‌ها را پاک می‌کند.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Test-Local.ps1
```

روی Linux و macOS از `pwsh -File ./scripts/Test-Local.ps1` استفاده کنید. [گزارش تطبیق با بریف و نتایج تست](docs/VERIFICATION.md) و [راهنمای بررسی دستی شش بخش](docs/REVIEW.md) در دسترس هستند.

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
