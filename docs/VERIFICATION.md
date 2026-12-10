# گزارش تطبیق با بریف و نتایج ارزیابی

محیط ارزیابی با Docker Compose اجرا می‌شود. مجموعه CI شامل تست Django، ساخت React، تست Go و آزمون یکپارچه Django، PostgreSQL، PHP و Go با حساب اپراتور و مشتری است. اجرای مخزن در [GitHub Actions](https://github.com/mahdinasirii/respina-cloud-panel/actions) قابل مشاهده است. خروجی‌های متنی پوشه verification-output شواهد نسخه قبلی‌اند. آزمون نسخه جاری از GitHub Actions قابل مشاهده است.

## ۱. بک‌اند Django

**خروجی.** ثبت و فهرست مشتریان، جزئیات مشتری، ثبت و فهرست سرویس‌های متعلق به مشتری و تغییر وضعیت سرویس در REST API. اعتبارسنجی داده، پاسخ خطا و کنترل دسترسی در سرور اعمال می‌شود.

**شاهد.** تست‌های Django برای ایجاد رکورد و اعتبارسنجی، یکتایی ایمیل، جست‌وجو و صفحه‌بندی، محدودیت والد سرویس، CSRF و تفکیک دسترسی‌ها موفق شدند. بررسی migration هم موفق بود. [سورس API](../backend/cloud/views.py) · [تست‌ها](../backend/cloud/tests.py) · [خروجی Django](verification-output/django.txt)

## ۲. فرانت‌اند React

**خروجی.** فهرست و ثبت مشتری، پرونده مشتری و سرویس‌های وابسته، ثبت سرویس، نمایش و تغییر وضعیت. پنل فارسی و واکنش‌گرا است و وضعیت بارگذاری، خطا، تلاش دوباره، جست‌وجو و فیلتر دارد.

**شاهد.** ساخت TypeScript و Vite موفق بود. ورود هر دو نقش، نمای کلی، فهرست مشتریان، وضعیت بارگذاری و خطا، ثبت مشتری و سرویس، جست‌وجو، فیلتر، تغییر وضعیت و واکنش‌گرایی با Chromium و API جنگو بررسی شدند. [سورس React](../frontend/src/) · [خروجی ساخت](verification-output/frontend-build.txt) · [خروجی مرورگر](verification-output/react-browser.txt)

## ۳. سرویس مستقل Go

**خروجی.** مسیر `/health` بدون شناسه، وضعیت اجرای فرایند را به‌صورت JSON می‌دهد. با `service_id`، وضعیت ثبت‌شده همان سرویس را از PostgreSQL می‌خواند.

**شاهد.** تست‌های Go با Race Detector پاس شدند. در تست یکپارچه، مشاهده تغییرهای Django و PHP از Go و پاسخ‌های `200`، `400` و `404` بررسی شدند. حالت قطعی دیتابیس با جایگزین آزمایشی وابستگی به‌صورت `503` بررسی شد. [سورس Go](../health/main.go) · [تست‌ها](../health/main_test.go) · [خروجی Go](verification-output/go.txt) · [خروجی HTTP](verification-output/integration.txt)

## ۴. ماژول PHP

**خروجی.** دریافت مشتری با شناسه، نمایش سرویس‌های همان مشتری و تغییر وضعیت با حساب اپراتور. ورودی‌ها در PHP اعتبارسنجی می‌شوند، نشست و CSRF از Django عبور می‌کنند و دسترسی به داده از API انجام می‌شود. ماژول PHP اتصال مستقیم یا ساخت کوئری SQL ندارد.

**شاهد.** بررسی نحو PHP و تغییر وضعیت موفق پاس شدند. شناسه نامعتبر، دسترسی به پرونده مشتری دیگر، تغییر وضعیت با حساب مشتری و درخواست بدون CSRF معتبر مطابق انتظار رد شدند. [سورس PHP](../php/index.php) · [خروجی بررسی نحو](verification-output/delivery-and-php-lint.txt) · [خروجی HTTP](verification-output/integration.txt)

## ۵. دیتابیس و معماری

**خروجی.** مدل مشتری و سرویس شامل فیلدهای بریف، رابطه یک‌به‌چند، قیود، ایندکس و migration است. مستند معماری کنترل مالکیت، مسیر تحلیل کارایی برای ۱۰۰ هزار مشتری و روند عیب‌یابی درخواست کند را توضیح می‌دهد.

**شاهد.** migration روی PostgreSQL در Compose اجرا شد. قیدها، رابطه والد و تفکیک دسترسی در تست‌ها سنجیده شدند. دسترسی فقط‌خواندنی Go در تست محلی بررسی شد. بخش ۱۰۰ هزار مشتری پاسخ طراحی و برنامه اندازه‌گیری است. [مدل‌ها](../backend/cloud/models.py) · [Migration](../backend/cloud/migrations/0001_initial.py) · [معماری و تصمیم‌ها](ARCHITECTURE.md)

## ۶. Git، Docker و مستندات

**خروجی.** مخزن Git، Dockerfile اجزا، فایل Compose، README نصب و اجرا و نمونه متغیرهای محیطی با مقادیر خالی. اسکریپت راه‌اندازی تنظیمات و اسرار زیرساخت محلی را تولید می‌کند و Git فایل `.env` را نادیده می‌گیرد. حساب کاربران با دستور تعاملی ساخته می‌شود و رمز آن‌ها در Django هش می‌شود.

**شاهد.** فایل Compose اعتبارسنجی و راه‌اندازی و تست HTTP با Docker Desktop ویندوز و GitHub Actions انجام شدند. [Compose](../compose.yaml) · [راهنمای اجرا](../README.md) · [پیکربندی CI](../.github/workflows/ci.yml) · [اعلام استفاده از AI](AI-USAGE.md) · [راهنمای تحویل دسترسی](ACCESS.md) · [خروجی تست ساخت حساب](verification-output/account-provisioning.txt)

## اجرای مجدد تست‌ها

از ریشه پروژه روی ویندوز، پس از اجرای پنل:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Test-Local.ps1
docker compose exec -T -e RESPINA_TEST_SQLITE=1 backend python manage.py test
docker compose exec -T php php -l /var/www/html/legacy/index.php
```

با Node.js و Go نصب‌شده، از ریشه پروژه:

```text
npm --prefix frontend ci
npm --prefix frontend run build
cd health
go test -race -v ./...
```

تست HTTP مستقلاً اتصال اجزا به PostgreSQL را می‌سنجد. تست‌های واحد Go برای شبیه‌سازی خطاهای خواندن از جایگزین آزمایشی وابستگی استفاده می‌کنند. خروجی `react-browser.txt` حاصل اجرای Chromium در محیط ارزیابی است. گزارش HTTP داخل بسته، نمونه اجرای نسخه قبلی است. خروجی اجرای فعلی و تست یکپارچه قابل تکرار در CI هستند.

## ارزیابی استقرار

مسیر Production در CI با HTTPS و CA آزمایشی، محدودیت دسترسی readiness، اجرای Django / PHP / Go و بازیابی پشتیبان در دیتابیس جداگانه بررسی می‌شود. سنجش DNS و صدور گواهی عمومی به مقصد واقعی نیاز دارد. [مسیر انتشار](PRODUCTION.md)
