# Respina Cloud Panel

پنل مدیریت مشتریان و سرویس‌های ابری برای تسک Full-Stack داده‌پردازی رسپینا. اپراتور مشتری و سرویس ثبت می‌کند و وضعیت سرویس را تغییر می‌دهد. حساب مشتری به پرونده و سرویس‌های خودش دسترسی خواندن دارد.

## اجرا در ویندوز

پیش‌نیازها Docker Desktop در حالت Linux containers و PowerShell هستند. برای دریافت ایمیج‌ها و وابستگی‌ها در اولین اجرا، اینترنت لازم است. PowerShell را در ریشه پروژه باز کنید.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Start-Local.ps1
```

پنل در [http://localhost:8080](http://localhost:8080) باز می‌شود. اجرای اولیه یک فایل `.env` با مقادیر تصادفی محلی ایجاد می‌کند و داده ساختگی دمو را می‌سازد. در دفعات بعدی داده‌ها و تنظیمات موجود حفظ می‌شوند.

- نقش اپراتور با نام کاربری `demo-operator`
- نقش مشتری با نام کاربری `demo-customer`
- رمز محلی هر دو حساب از خط `DEMO_PASSWORD` در فایل `.env` خوانده می‌شود. این مقدار را در گزارش یا ریپو قرار ندهید.

برای پورت دیگر، قبل از اولین اجرا فایل محیط را با دستور زیر ایجاد کنید. اگر فایل قبلاً ساخته شده، `PANEL_PORT` را در همان فایل عوض کنید و مجدداً Compose را بالا بیاورید.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Initialize-Environment.ps1 -Demo -Port 8090
docker compose up -d --build --wait
```

### توقف و عیب‌یابی

```powershell
docker compose ps
docker compose logs --tail 80 gateway backend php health
docker compose down
```

`docker compose down` داده را در volume نگه می‌دارد. اگر اجرای اول با خطای دریافت ایمیج یا پکیج متوقف شد، ابتدا اتصال Docker Desktop به اینترنت را بررسی و فرمان راه‌اندازی را تکرار کنید.

## مسیر دموی محصول

1. با حساب اپراتور وارد شوید. در فهرست، ایمیل یا نام یک مشتری را جست‌وجو کنید.
2. مشتری تازه ثبت کنید. در پرونده او یک سرویس از نوع سرور مجازی اضافه کنید.
3. وضعیت آن سرویس را تعلیق کنید و با فیلتر «تعلیق‌شده» مشاهده‌اش کنید.
4. از «نمای PHP» وارد همان پرونده شوید و سرویس را فعال کنید.
5. شناسه همان سرویس را در نمونه Go زیر قرار دهید. سپس با حساب مشتری وارد شوید. پرونده دمو برای این حساب «آرمان رضایی» است.

```powershell
docker compose exec -T health wget -qO- http://127.0.0.1:8081/health
$ServiceId = 1 # شناسه نمایش‌داده‌شده کنار نام سرویس را جایگزین کنید
docker compose exec -T health wget -qO- "http://127.0.0.1:8081/health?service_id=$ServiceId"
```

Go داخل شبکه Compose است. وضعیت `healthy` مربوط به اجرای Go است و `service_status` وضعیت مدیریتی رکورد سرویس در PostgreSQL را گزارش می‌کند.

## تست‌ها

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Test-Local.ps1
docker compose exec -T -e RESPINA_TEST_SQLITE=1 backend python manage.py test
```

تست Smoke با حساب اپراتور و مشتری از مسیر Gateway کار می‌کند، وضعیت را بین Django، PHP و Go می‌سنجد، وضعیت اولیه را بازمی‌گرداند و دسترسی متقاطع و CSRF را بررسی می‌کند. CI شامل تست Django، ساخت React، تست Go و اجرای Smoke در Compose است.

## ساختار سورس

- `backend/` شامل Django، API، مدل‌ها، migration و تست‌های دسترسی است.
- `frontend/` شامل React و TypeScript، پنل فارسی، جست‌وجوی مشتری و فیلتر سرویس است.
- `health/` سرویس مستقل Go و تست پاسخ‌های HTTP است.
- `php/` نمای سمت‌سرور مشتری و فرم تغییر وضعیت است.
- `deploy/` تنظیم Gateway و ساخت نقش‌های دیتابیس را نگه می‌دارد.
- [معماری، ساختار دیتابیس و قرارداد API](docs/ARCHITECTURE.md)

## اعلام استفاده از هوش مصنوعی

از **OpenAI Codex در ChatGPT** برای تحلیل بریف، طراحی اولیه، پیاده‌سازی، تولید تست و مستندات و رفع ایرادهای پروژه استفاده شده است. ابزارهای راستی‌آزمایی پروژه شامل تست Django، تست Go، TypeScript/Vite، تست HTTP و بررسی در مرورگر هستند.
