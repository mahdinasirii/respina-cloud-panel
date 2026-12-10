# Respina Cloud Panel

پنل مدیریت مشتریان و سرویس‌های ابری. اپراتور می‌تواند مشتری و سرویس ثبت کند، سرویس‌های هر پرونده را ببیند و وضعیت آن‌ها را تغییر دهد. حساب مشتری به اطلاعات و سرویس‌های پرونده خودش دسترسی خواندن دارد.

## راه‌اندازی و ورود

**۱. اجرای محیط بررسی.** Docker Desktop را در حالت Linux containers باز کنید. از ریشه پروژه در PowerShell دستور زیر را بزنید. دریافت ایمیج‌ها و وابستگی‌ها در اولین اجرا به اینترنت نیاز دارد.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Start-Local.ps1
```

روی Linux و macOS با Docker Compose و PowerShell 7 از `pwsh -File ./scripts/Start-Local.ps1` استفاده کنید.

**۲. دریافت رمز و ورود.** پس از بالا آمدن سرویس‌ها، این دستور رمز محلی دمو را در کلیپ‌بورد کپی می‌کند. در [http://127.0.0.1:8080](http://127.0.0.1:8080) نام کاربری زیر را وارد و رمز را جای‌گذاری کنید.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Show-DemoAccess.ps1 -Copy
```

- **`demo-operator`** برای ثبت مشتری، مشاهده و ثبت سرویس و تغییر وضعیت.
- **`demo-customer`** برای مشاهده پرونده نمونه آرمان رضایی و سرویس‌های همان پرونده.

برای خواندن رمز در ترمینال، گزینه `-Copy` را بردارید. برای دریافت رمز مشتری، `-Role Customer` را به همان دستور اضافه کنید. روی Linux و macOS از `pwsh -File ./scripts/Show-DemoAccess.ps1` استفاده کنید. نصب تازه دو حساب نمونه با رمزهای تصادفی جداگانه و داده ساختگی ایجاد می‌کند. به‌روزرسانی نصب قبلی از رمز موجود استفاده می‌کند. دسترسی به مخزن خصوصی و ورود به پنل دو حساب مستقل هستند. [جزئیات نقش‌ها و تحویل دسترسی](docs/ACCESS.md)

پورت پیش‌فرض در `PANEL_PORT` در فایل محلی `.env` تنظیم می‌شود. اگر پورت را تغییر دادید، اسکریپت راه‌اندازی را دوباره اجرا کنید.

## سناریوی ارزیابی

1. با حساب اپراتور وارد شوید. نمای کلی، تعداد مشتریان و وضعیت سرویس‌ها را نشان می‌دهد. در بخش مشتریان، یک پرونده پیدا کنید یا مشتری تازه‌ای بسازید.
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
