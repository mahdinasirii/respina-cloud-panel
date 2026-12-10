<?php
declare(strict_types=1);

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

const SERVICE_TYPES = ['cloud_server' => 'سرور ابری', 'vps' => 'سرور مجازی', 'storage' => 'فضای ذخیره‌سازی'];
const STATUS_LABELS = ['active' => 'فعال', 'suspended' => 'تعلیق‌شده'];

function html(mixed $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function positiveId(mixed $value): int
{
    if (!is_string($value) || !preg_match('/^[1-9][0-9]*$/D', $value)) {
        throw new RuntimeException('شناسه باید یک عدد صحیح مثبت باشد.', 400);
    }
    $id = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($id === false) {
        throw new RuntimeException('شناسه خارج از محدوده است.', 400);
    }
    return $id;
}

/** Each path is built locally. User input cannot replace the upstream host. */
function django(string $path, string $method = 'GET', ?array $data = null, ?string $csrf = null): array
{
    $base = getenv('RESPINA_DJANGO_URL') ?: 'http://backend:8000';
    $connection = curl_init($base . $path);
    $headers = ['Accept: application/json', 'Host: ' . ($_SERVER['HTTP_HOST'] ?? 'localhost')];
    foreach (['HTTP_COOKIE' => 'Cookie', 'HTTP_ORIGIN' => 'Origin', 'HTTP_REFERER' => 'Referer', 'HTTP_X_FORWARDED_PROTO' => 'X-Forwarded-Proto'] as $key => $header) {
        if (isset($_SERVER[$key])) {
            $headers[] = $header . ': ' . $_SERVER[$key];
        }
    }
    if ($data !== null) {
        $headers[] = 'Content-Type: application/json';
        $headers[] = 'X-CSRFToken: ' . $csrf;
        curl_setopt($connection, CURLOPT_POSTFIELDS, json_encode($data, JSON_THROW_ON_ERROR));
    }
    curl_setopt_array($connection, [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 2,
        CURLOPT_TIMEOUT => 5,
    ]);
    $response = curl_exec($connection);
    $code = (int) curl_getinfo($connection, CURLINFO_RESPONSE_CODE);
    if ($response === false || $code >= 500) {
        throw new RuntimeException('ارتباط با سرویس اصلی برقرار نشد.', 503);
    }
    if ($code === 403 || $code === 401) {
        throw new RuntimeException('برای این عملیات دسترسی لازم را ندارید.', 403);
    }
    if ($code === 404) {
        throw new RuntimeException('پرونده یا سرویس درخواستی در دسترس نیست.', 404);
    }
    if ($code === 400) {
        throw new RuntimeException('درخواست معتبر نیست.', 400);
    }
    $decoded = json_decode($response, true);
    if ($code < 200 || $code >= 300 || !is_array($decoded)) {
        throw new RuntimeException('پاسخ سرویس اصلی قابل پردازش نیست.', 502);
    }
    return $decoded;
}

$error = '';
$customer = null;
$services = [];
$operator = false;
$token = '';
$page = 1;
$pageData = [];
try {
    $method = $_SERVER['REQUEST_METHOD'];
    if (!in_array($method, ['GET', 'POST'], true)) {
        header('Allow: GET, POST');
        throw new RuntimeException('روش درخواست پشتیبانی نمی‌شود.', 405);
    }
    $id = positiveId($_GET['customer_id'] ?? null);
    $page = isset($_GET['page']) ? positiveId($_GET['page']) : 1;
    $root = '/api/customers/' . $id . '/';
    $identity = django('/api/session/');
    if (!$identity['user']) {
        header('Location: /', true, 303);
        exit;
    }
    $operator = $identity['user']['operator'] === true;
    $token = $identity['csrf_token'];
    if ($method === 'POST') {
        $serviceId = positiveId($_POST['service_id'] ?? null);
        $status = $_POST['status'] ?? null;
        $csrf = $_POST['csrf'] ?? null;
        if (!$operator) {
            throw new RuntimeException('فقط اپراتور می‌تواند وضعیت را تغییر دهد.', 403);
        }
        if (!is_string($status) || !isset(STATUS_LABELS[$status]) ||
            !is_string($csrf) || !preg_match('/^[A-Za-z0-9]{64}$/D', $csrf)) {
            throw new RuntimeException('وضعیت یا اعتبار درخواست معتبر نیست.', 400);
        }
        django($root . 'services/' . $serviceId . '/status/', 'PATCH', ['status' => $status], $csrf);
        header('Location: /legacy/?customer_id=' . $id . '&page=' . $page, true, 303);
        exit;
    }
    $customer = django($root);
    $pageData = django($root . 'services/?page=' . $page);
    $services = $pageData['results'];
} catch (RuntimeException $exception) {
    $error = $exception->getMessage();
    http_response_code($exception->getCode() ?: 500);
}
?>
<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>نمای PHP مشتری</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f3f6f6;color:#172629;font:16px/1.7 Tahoma,sans-serif}
.bar{background:#111e21;color:#eefafa;padding:15px max(4vw,18px);font-weight:bold}
main{width:min(92%,980px);margin:26px auto}
header,article,aside{background:#fff;border:1px solid #dce6e7;border-radius:10px;padding:16px 20px;margin:10px 0;overflow-wrap:anywhere}
h1,h2,p{margin:0 0 .45rem}
h1{font-size:1.5rem}
h2{font-size:1rem}
a{color:#006d7b}
.back-link{display:inline-block;margin-bottom:9px;font-size:.9rem;font-weight:bold}
article{display:flex;justify-content:space-between;align-items:center;gap:12px}
article p{color:#52676b;margin:0}
button{font:inherit;font-size:.88rem;padding:7px 12px;border:1px solid #c2d9dc;border-radius:7px;background:#edf7f8;color:#056977;cursor:pointer}
a:focus-visible,button:focus-visible{outline:2px solid #007889;outline-offset:4px}
nav{display:flex;gap:1rem}
aside{color:#842c36;background:#fff2f3}
.pill{font-size:.82rem;font-weight:bold;padding:3px 8px;border-radius:5px}
.active{background:#e8f5ec;color:#226343}
.suspended{background:#fbf0dd;color:#815211}
@media(max-width:520px){article{display:block}form{margin-top:9px}}
</style>
</head>
<body>
<div class="bar">پنل ابری / نمای PHP</div>
<main>
<a class="back-link" href="<?= isset($id) ? '/#/customers/' . html($id) : '/' ?>">بازگشت به پنل</a>
<?php if ($error !== ''): ?>
<aside role="alert"><?= html($error) ?></aside>
<?php elseif ($customer !== null): ?>
<header>
<h1><?= html($customer['full_name']) ?></h1>
<p>پرونده مشتری در نمای PHP · شناسه <?= html($customer['id']) ?></p>
<p><bdi><?= html($customer['email']) ?></bdi> · <bdi><?= html($customer['phone']) ?></bdi></p>
<p>تاریخ ثبت <bdi><?= html(substr($customer['created_at'], 0, 10)) ?></bdi></p>
</header>
<h2>سرویس‌های مشتری</h2>
<?php if ($services === []): ?><p>هنوز سرویسی ثبت نشده است.</p><?php endif ?>
<?php foreach ($services as $service): ?>
<article>
<div><h2><bdi><?= html($service['name']) ?></bdi></h2><p><?= html(SERVICE_TYPES[$service['service_type']] ?? $service['service_type']) ?> · <span class="pill <?= html($service['status']) ?>"><?= html(STATUS_LABELS[$service['status']] ?? $service['status']) ?></span></p></div>
<?php if ($operator): ?>
<form method="post">
<input type="hidden" name="service_id" value="<?= html($service['id']) ?>">
<input type="hidden" name="status" value="<?= $service['status'] === 'active' ? 'suspended' : 'active' ?>">
<input type="hidden" name="csrf" value="<?= html($token) ?>">
<button type="submit"><?= $service['status'] === 'active' ? 'تعلیق سرویس' : 'فعال‌سازی سرویس' ?></button>
</form>
<?php endif ?>
</article>
<?php endforeach ?>
<nav aria-label="صفحه‌بندی">
<?php if ($pageData['previous']): ?><a href="?customer_id=<?= html($id) ?>&amp;page=<?= $page - 1 ?>">صفحه قبلی</a><?php endif ?>
<?php if ($pageData['next']): ?><a href="?customer_id=<?= html($id) ?>&amp;page=<?= $page + 1 ?>">صفحه بعدی</a><?php endif ?>
</nav>
<?php endif ?>
</main>
</body>
</html>
