# بررسی دستی شش بخش بریف

از ریشه پروژه، محیط و حساب اپراتور را طبق [README](../README.md) راه‌اندازی کنید. یک مشتری ساختگی با ایمیل یکتا و سرویس `Review VPS` بسازید. شناسه هر دو را برای بررسی تطبیق در سرویس‌ها یادداشت کنید.

## ۱. Django

با حساب اپراتور وارد شوید، DevTools را روی تب Network و فیلتر Fetch/XHR قرار دهید. در پنل مشتری ایجاد کنید، فهرست و جزئیات او را ببینید، سرویس بسازید و وضعیتش را تغییر دهید. درخواست‌های ایجاد باید `201` و خواندن و تغییر موفق باید `200` بدهند. قرارداد دقیق مسیر‌ها در [مستند معماری](ARCHITECTURE.md) آمده است.

برای پوشش اعتبارسنجی و دسترسی، تست‌های Django را از PowerShell اجرا کنید.

```powershell
docker compose exec -T -e RESPINA_TEST_SQLITE=1 backend python manage.py test cloud -v 2
```

انتظار می‌رود پایان اجرا `Ran 8 tests` و `OK` باشد.

## ۲. React

پس از ورود، مشتریان اخیر و خلاصه سرویس‌ها را در نمای کلی بررسی کنید. سپس از منوی کناری به فهرست مشتریان بروید. مشتری را با ایمیل جست‌وجو و پرونده را باز کنید. نوع `VPS` و وضعیت را فیلتر کنید. یک سرویس را تعلیق و سپس فعال کنید. در عرض حدود ۳۹۰ پیکسل، فرم، فیلتر و اقدام ردیف باید قابل استفاده باشند. در Network یک درخواست کند و یک درخواست Offline را بررسی کنید، سپس اتصال را برگردانید و «تلاش دوباره» را بزنید.

## ۳. Go

شناسه سرویس مرحله قبل را جایگزین `1` کنید.

```powershell
$ServiceId = 1
docker compose exec -T health wget -qO- http://127.0.0.1:8081/health
docker compose exec -T health wget -qO- "http://127.0.0.1:8081/health?service_id=$ServiceId"
docker compose exec -T health wget -S -O - 'http://127.0.0.1:8081/health?service_id=abc'
docker compose exec -T health wget -S -O - 'http://127.0.0.1:8081/health?service_id=9223372036854775807'
```

انتظار به‌ترتیب `healthy`، وضعیت ثبت‌شده همان سرویس، `400` و `404` است. خروجی غیرصفر wget برای درخواست‌های خطا مورد انتظار است.

## ۴. PHP

با حساب اپراتور روی «نمای PHP» همان پرونده بزنید. شناسه و نام سرویس را کنترل کنید. وضعیت را از PHP تغییر دهید و بعد در React و پاسخ Go مقایسه کنید. مسیر `/legacy/?customer_id=abc` باید ورودی را رد کند. برای یک پرونده دیگر طبق [راهنمای دسترسی](ACCESS.md) حساب مشتری بسازید و در پنجره جداگانه وارد شوید. در React مشتری، دکمه «نمای PHP» نباید نمایش داده شود. نمای پرونده خودش باید خواندنی باشد و پرونده آزمایشی اپراتور باید رد شود.

## ۵. PostgreSQL و معماری

```powershell
docker compose exec -T db psql -U respina_admin -d respina -c '\d cloud_cloudservice'
docker compose exec -T db psql -U respina_admin -d respina -c "SELECT id, customer_id, status FROM cloud_cloudservice WHERE id = $ServiceId;"
```

کلید خارجی و شناسه‌ها را با پرونده React تطبیق دهید. برای ردیابی درخواست، مقدار `X-Request-ID` را در Network با خطوط `docker compose logs --tail 100 backend` مقایسه کنید. پاسخ طراحی مقیاس ۱۰۰ هزار مشتری و مسیر عیب‌یابی در [مستند معماری](ARCHITECTURE.md) آمده است.

## ۶. Docker، Git و تحویل

```powershell
docker compose ps
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Test-Local.ps1
git check-ignore .env
git ls-files -- .env
```

تست یکپارچه باید با `PASS: gateway, Django, PHP, Go and data isolation` پایان یابد. در نسخه Git، خروجی دستور آخر باید خالی باشد. در ZIP، README و چهار پوشه سورس را همراه با Compose، معماری و اعلام استفاده از AI بررسی کنید.
