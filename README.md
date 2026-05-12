# AmyraxVPN Deno Deploy Version

این نسخه از پروژه‌ی Netlify Edge Function به Deno Deploy تبدیل شده است.

## فایل‌ها

- `main.ts`: هندلر اصلی Deno؛ همه‌ی درخواست‌ها را به `TARGET_DOMAIN` رله می‌کند.
- `public/index.html`: صفحه‌ی اصلی پروژه.
- `deno.json`: تسک‌های اجرای محلی و تنظیمات deploy.

## اجرای محلی

```bash
TARGET_DOMAIN="https://your-panel-domain.com:443" deno task start
```

بعد در مرورگر باز کنید:

```text
http://localhost:8000
```

## تنظیم روی Deno Deploy

در پنل Deno Deploy این Environment Variable را بگذارید:

```text
TARGET_DOMAIN=https://your-panel-domain.com:443
```

اختیاری:

```text
INDEX_URL=https://amyrax125.github.io/NETLIFY/
```

اگر `INDEX_URL` را نگذارید، فایل `public/index.html` همین پروژه سرو می‌شود.

## نکته

این نسخه برای رله‌ی HTTP/XHTTP طراحی شده است. اگر کلاینت شما WebSocket واقعی لازم داشته باشد، باید هندلر WebSocket جداگانه اضافه شود.
