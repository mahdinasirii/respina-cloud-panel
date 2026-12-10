# تحویل دسترسی و نقش‌ها

## دسترسی به مخزن

ارزیاب سورس را از ZIP یا با پذیرش دعوت مخزن خصوصی دریافت می‌کند. دعوت GitHub و حساب پنل دو فرایند مستقل هستند. [راهنمای دعوت به مخزن خصوصی](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/inviting-collaborators-to-a-personal-repository)

## راه‌اندازی حساب در محیط ارزیابی

نصب تازه با دیتابیس خالی شروع می‌شود. فردی که Docker محل اجرا را مدیریت می‌کند پس از راه‌اندازی، حساب اپراتور نام‌دار می‌سازد و رمز را در اعلان تعاملی انتخاب می‌کند.

```powershell
docker compose exec backend python manage.py provision_account --role operator
```

فیلدهای `Username`، `Password` و `Confirm password` در ترمینال ظاهر می‌شوند. هنگام تایپ رمز کاراکترها نمایش داده نمی‌شوند. رمز باید حداقل ۱۲ کاراکتر داشته باشد و بررسی‌های Django را بگذراند. رمز حساب در دیتابیس به‌صورت هش ذخیره می‌شود. [مدیریت رمز در Django](https://docs.djangoproject.com/en/5.2/topics/auth/passwords/) · [راهنمای ذخیره رمز OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)

برای بررسی نقش مشتری، اول از پنل یک مشتری ثبت و شناسه پرونده را یادداشت کنید. در مثال زیر `12` را با همان شناسه عوض کنید.

```powershell
docker compose exec backend python manage.py provision_account --role customer --customer-id 12
```

| نقش | مشاهده | تغییر |
| --- | --- | --- |
| اپراتور | پرونده‌ها و سرویس‌های این نصب | ثبت مشتری، ثبت سرویس و تغییر وضعیت |
| مشتری | فقط پرونده مرتبط با حساب و سرویس‌های آن | خواندنی |

دسترسی در Django بررسی می‌شود. PHP و React از همان API استفاده می‌کنند. Go از شبکه داخلی Compose و نقش فقط‌خواندنی PostgreSQL استفاده می‌کند.

برای واگذاری یک محیط نصب‌شده به افراد دیگر، مدیر همان محیط حساب نام‌دار و نقش لازم را تعریف می‌کند و دریافت یا تنظیم اعتبار ورود را از کانال کنترل‌شده سازمان انجام می‌دهد. بسته تحویل شامل دستور راه‌اندازی و فرایند ساخت حساب است. حساب‌های یک نصب آزمایشی قدیمی در volume همان نصب باقی می‌مانند. برای محیط ارزیابی از نصب تازه یا حساب‌های نام‌دار جدید استفاده کنید.
