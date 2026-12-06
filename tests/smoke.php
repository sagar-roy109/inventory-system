<?php

/*
 * End-to-end check run by GitHub Actions before every deploy.
 * It installs the app on a throw-away SQLite database, then records a
 * product, photo, purchase, sale and expense and checks the numbers.
 *
 *   php -S 127.0.0.1:8123 -t public server.php &
 *   php tests/smoke.php http://127.0.0.1:8123
 */

$base = rtrim($argv[1] ?? 'http://127.0.0.1:8123', '/');
$ch = curl_init();
$version = null;
$failures = 0;
$checks = 0;

function check(bool $ok, string $label, mixed $detail = null): void
{
    global $failures, $checks;
    $checks++;
    if ($ok) {
        echo "  ok    $label\n";

        return;
    }
    $failures++;
    echo "  FAIL  $label".($detail !== null ? ' => '.substr(is_string($detail) ? $detail : json_encode($detail), 0, 600) : '')."\n";
}

function xsrf(): string
{
    global $ch;
    foreach (curl_getinfo($ch, CURLINFO_COOKIELIST) as $line) {
        $parts = explode("\t", $line);
        if (($parts[5] ?? '') === 'XSRF-TOKEN') {
            return urldecode($parts[6]);
        }
    }

    return '';
}

/** @return array{status:int, headers:array<string,string>, body:string, json:?array} */
function request(string $method, string $path, array $o = []): array
{
    global $ch, $base, $version;

    curl_reset($ch);
    $headers = $o['headers'] ?? [];
    if (! empty($o['inertia'])) {
        $headers[] = 'X-Inertia: true';
        $headers[] = 'Accept: text/html, application/xhtml+xml';
        $headers[] = 'X-Requested-With: XMLHttpRequest';
        if ($version) {
            $headers[] = 'X-Inertia-Version: '.$version;
        }
    }
    if ($method !== 'GET') {
        $headers[] = 'X-XSRF-TOKEN: '.xsrf();
    }

    $options = [
        CURLOPT_URL => str_starts_with($path, 'http') ? $path : $base.$path,
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HEADER => true,
        CURLOPT_COOKIEFILE => '',
        CURLOPT_FOLLOWLOCATION => $method === 'GET' && ($o['follow'] ?? false),
        CURLOPT_TIMEOUT => 60,
    ];
    if (isset($o['json'])) {
        $headers[] = 'Content-Type: application/json';
        $options[CURLOPT_POSTFIELDS] = json_encode($o['json']);
    } elseif (isset($o['form'])) {
        $options[CURLOPT_POSTFIELDS] = http_build_query($o['form']);
    } elseif (isset($o['multipart'])) {
        $options[CURLOPT_POSTFIELDS] = $o['multipart'];
    }
    $options[CURLOPT_HTTPHEADER] = $headers;
    curl_setopt_array($ch, $options);

    $raw = curl_exec($ch);
    if ($raw === false) {
        echo 'Request failed: '.curl_error($ch)."\n";
        exit(1);
    }
    $size = curl_getinfo($ch, CURLINFO_HEADER_SIZE);
    $head = substr($raw, 0, $size);
    $body = substr($raw, $size);
    $parsed = [];
    foreach (explode("\r\n", $head) as $line) {
        if (str_contains($line, ':')) {
            [$k, $v] = explode(':', $line, 2);
            $parsed[strtolower(trim($k))] = trim($v);
        }
    }

    return [
        'status' => curl_getinfo($ch, CURLINFO_RESPONSE_CODE),
        'headers' => $parsed,
        'body' => $body,
        'json' => json_decode($body, true),
    ];
}

function pageFromHtml(string $html): ?array
{
    if (preg_match('/data-page="([^"]*)"/', $html, $m)) {
        $page = json_decode(html_entity_decode($m[1], ENT_QUOTES), true);
        if (isset($page['component'])) {
            return $page;
        }
    }
    if (preg_match('#<script[^>]*data-page[^>]*>(.*?)</script>#s', $html, $m)) {
        return json_decode($m[1], true);
    }

    return null;
}

/** Open a React page the way the browser does after the first load. */
function page(string $path): array
{
    $res = request('GET', $path, ['inertia' => true]);
    if ($res['status'] !== 200 || ! isset($res['json']['component'])) {
        check(false, "GET $path", $res['status'].' '.$res['body']);

        return ['component' => null, 'props' => []];
    }

    return $res['json'];
}

/** Submit a form like React does; returns the page shown afterwards. */
function submit(string $method, string $path, array $data = [], ?string $from = null): array
{
    global $base;
    // The browser always says which screen the form was on; "go back" answers rely on it.
    $res = request($method, $path, ['inertia' => true, 'json' => $data, 'headers' => ['Referer: '.$base.($from ?? $path)]]);
    if (! in_array($res['status'], [302, 303], true)) {
        check(false, "$method $path redirects", $res['status'].' '.$res['body']);

        return ['component' => null, 'props' => ['errors' => ['http' => $res['status']]]];
    }

    return page($res['headers']['location']);
}

echo "Installer\n";
$res = request('GET', '/', ['follow' => true]);
check($res['status'] === 200 && str_contains($res['body'], 'Set up your store'), 'fresh site opens the installer', $res['status']);
check(! str_contains($res['body'], 'class="n"'), 'all server checks pass', $res['body']);
preg_match('/name="_token" value="([^"]+)"/', $res['body'], $m);

$res = request('POST', '/install', ['form' => [
    '_token' => $m[1] ?? '',
    'store_name' => 'Thread & Co',
    'currency' => '$',
    'timezone' => 'America/Toronto',
    'db_type' => 'sqlite',
    'admin_name' => 'Test Admin',
    'admin_email' => 'admin@example.com',
    'admin_password' => 'password123',
    'admin_password_confirmation' => 'password123',
]]);
check($res['status'] === 302 && rtrim($res['headers']['location'] ?? '', '/') === $base, 'install finishes and redirects to the dashboard', $res['status'].' '.($res['headers']['location'] ?? '').' '.$res['body']);

$res = request('GET', '/', ['follow' => true]);
$first = pageFromHtml($res['body']);
check($res['status'] === 200 && ($first['component'] ?? null) === 'Dashboard', 'dashboard loads signed in', $res['status'].' '.substr($res['body'], 0, 400));
$version = $first['version'] ?? null;
check(($first['props']['store']['name'] ?? null) === 'Thread & Co', 'store name is shared with React');
check(preg_match('#(/build/assets/[^"]+\.js)#', $res['body'], $asset) === 1, 'page references the built React bundle');
if (! empty($asset[1])) {
    check(request('GET', $asset[1])['status'] === 200, 'React bundle is served');
}
check(request('GET', '/install')['status'] === 302, 'installer is locked after install');

echo "Records\n";
$p = submit('POST', '/categories', ['name' => 'Shirts']);
check($p['component'] === 'Categories/Index' && count($p['props']['categories'] ?? []) === 1, 'category added', $p['props']['errors'] ?? null);

$photo = sys_get_temp_dir().'/smoke-photo.png';
$im = imagecreatetruecolor(2400, 1800);
for ($i = 0; $i < 400; $i++) {
    imagefilledellipse($im, random_int(0, 2400), random_int(0, 1800), random_int(40, 400), random_int(40, 400), imagecolorallocate($im, random_int(0, 255), random_int(0, 255), random_int(0, 255)));
}
imagepng($im, $photo);
$res = request('POST', '/products/image', ['headers' => ['Accept: application/json'], 'multipart' => ['image' => new CURLFile($photo, 'image/png', 'photo.png')]]);
$image = $res['json']['name'] ?? '';
check($res['status'] === 200 && preg_match('/^[a-f0-9]{32}\.(webp|jpg)$/', $image) === 1, 'photo uploaded by AJAX', $res['status'].' '.$res['body']);
check(($res['json']['after'] ?? PHP_INT_MAX) < filesize($photo), 'photo was made smaller ('.filesize($photo).' -> '.($res['json']['after'] ?? '?').' bytes)');
check(request('GET', parse_url($res['json']['url'] ?? '/missing', PHP_URL_PATH))['status'] === 200, 'optimized photo is served');

$p = submit('POST', '/products', [
    'name' => 'Linen Shirt', 'sku' => 'LS-M-WHT', 'category_id' => 1, 'size' => 'M', 'color' => 'White',
    'cost_price' => '10.00', 'sale_price' => '25.00', 'stock' => 2, 'low_stock' => 3, 'image' => $image,
]);
$product = $p['props']['products']['data'][0] ?? [];
check($p['component'] === 'Products/Index' && ($product['name'] ?? '') === 'Linen Shirt', 'product added', $p['props']['errors'] ?? null);
check(str_contains($product['thumb_url'] ?? '', '_t.'), 'product has a thumbnail');
check(($product['is_low'] ?? false) === true, 'low stock is flagged');

$res = request('POST', '/products/image', ['headers' => ['Accept: application/json'], 'multipart' => ['image' => new CURLFile(__FILE__, 'text/plain', 'smoke.php')]]);
check($res['status'] === 422, 'non-image upload is rejected', $res['status']);

$lookup = request('GET', '/products/lookup?q=linen', ['headers' => ['Accept: application/json']]);
check(($lookup['json'][0]['name'] ?? '') === 'Linen Shirt', 'product picker search works', $lookup['body']);

$today = $first['props']['todayDate'] ?? '';
check(preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $today) === 1, 'today\'s date is shared with React', $today);
$p = submit('POST', '/purchases', ['purchased_on' => $today, 'supplier' => 'Mill House', 'payment_method' => 'card', 'note' => '', 'items' => [['product_id' => 1, 'qty' => 10, 'price' => '12.00']]]);
check($p['component'] === 'Purchases/Index' && (float) ($p['props']['total'] ?? 0) === 120.0, 'purchase recorded (10 x 12.00)', $p['props']['errors'] ?? $p['props']['total'] ?? null);

$p = submit('POST', '/sales', ['sold_on' => $today, 'customer' => 'Walk-in', 'payment_method' => 'cash', 'discount' => '5.00', 'note' => '', 'items' => [['product_id' => 1, 'qty' => 99, 'price' => '25.00']]], '/sales/create');
check($p['component'] === 'Sales/Create' && isset($p['props']['errors']['items']), 'selling more than stock is refused', $p['props']['errors'] ?? null);

$p = submit('POST', '/sales', ['sold_on' => $today, 'customer' => 'Walk-in', 'payment_method' => 'cash', 'discount' => '5.00', 'note' => '', 'items' => [['product_id' => 1, 'qty' => 3, 'price' => '25.00']]]);
$sale = $p['props']['sales']['data'][0] ?? [];
check($p['component'] === 'Sales/Index' && (float) ($sale['total'] ?? 0) === 70.0, 'sale recorded (3 x 25.00 - 5.00 = 70.00)', $p['props']['errors'] ?? $sale);
check((float) ($sale['profit'] ?? 0) === 34.0, 'sale profit uses the latest cost (70 - 3 x 12 = 34)', $sale);

$p = submit('POST', '/expenses', ['spent_on' => $today, 'category' => 'Rent', 'amount' => '20.00', 'payment_method' => 'card', 'note' => 'December']);
check($p['component'] === 'Expenses/Index' && (float) ($p['props']['total'] ?? 0) === 20.0, 'expense recorded', $p['props']['errors'] ?? null);
$p = submit('PUT', '/expenses/1', ['spent_on' => $today, 'category' => 'Rent', 'amount' => '24.00', 'payment_method' => 'card', 'note' => 'December']);
check((float) ($p['props']['total'] ?? 0) === 24.0, 'expense edited');

echo "Numbers\n";
$d = page('/')['props'];
check((float) $d['month']['sales'] === 70.0 && (float) $d['month']['gross'] === 34.0 && (float) $d['month']['net'] === 10.0, 'dashboard: sales 70, gross 34, net 10', $d['month'] ?? null);
check((float) $d['month']['methods']['cash']['sales'] === 70.0 && (float) $d['month']['methods']['card']['purchases'] === 120.0 && (float) $d['month']['methods']['card']['expenses'] === 24.0, 'dashboard: cash and card split');
check((int) $d['stockUnits'] === 9 && (float) $d['stockValue'] === 108.0, 'stock: 2 + 10 - 3 = 9 units worth 108', [$d['stockUnits'], $d['stockValue']]);
check(count($d['chart']['labels']) === 30 && (float) end($d['chart']['sales']) === 70.0, 'chart has 30 days and today\'s sales');
check(($d['top'][0]['qty'] ?? 0) === 3, 'best sellers list');

$r = page("/reports?from=$today&to=$today")['props'];
check((float) $r['summary']['cashflow'] === -74.0 && (float) $r['summary']['discount'] === 5.0, 'report: cash flow 70 - 120 - 24 = -74', $r['summary'] ?? null);
check(($r['products'][0]['profit'] ?? 0) == 39.0 && ($r['expenseCategories'][0]['category'] ?? '') === 'Rent', 'report: products and expense categories');
$csv = request('GET', "/reports?from=$today&to=$today&export=sales");
check($csv['status'] === 200 && str_contains($csv['headers']['content-type'] ?? '', 'text/csv') && str_contains($csv['body'], 'Walk-in'), 'report downloads as CSV', $csv['status']);

echo "Pages\n";
$pages = [
    '/products' => 'Products/Index', '/products?q=linen&stock=low' => 'Products/Index', '/products/create' => 'Products/Form',
    '/products/1/edit' => 'Products/Form', '/categories' => 'Categories/Index', '/sales' => 'Sales/Index',
    '/sales?q=linen&method=cash' => 'Sales/Index', '/sales/create' => 'Sales/Create', '/sales/1' => 'Sales/Show',
    '/purchases' => 'Purchases/Index', '/purchases/create' => 'Purchases/Create', '/purchases/1' => 'Purchases/Show',
    '/expenses' => 'Expenses/Index', '/expenses/1/edit' => 'Expenses/Index', '/reports' => 'Reports/Index',
    '/search?q=linen' => 'Search', '/search?q=1' => 'Search', '/users' => 'Users/Index', '/users/create' => 'Users/Form',
    '/users/1/edit' => 'Users/Form', '/settings' => 'Settings/Edit',
];
foreach ($pages as $path => $component) {
    check(page($path)['component'] === $component, "$path shows $component");
}
$s = page('/search?q=linen')['props'];
check(count($s['products']) === 1 && count($s['sales']) === 1 && count($s['purchases']) === 1, 'search finds the product, its sale and its purchase');

echo "Admins and sign-in\n";
$p = submit('POST', '/users', ['name' => 'Second Admin', 'email' => 'Second@Example.com', 'password' => 'password456', 'password_confirmation' => 'password456']);
check(count($p['props']['users'] ?? []) === 2, 'second admin added', $p['props']['errors'] ?? null);
$p = submit('PUT', '/settings', ['store_name' => 'Thread & Co', 'currency' => '£', 'timezone' => 'Europe/London']);
check(($p['props']['store']['currency'] ?? '') === '£', 'settings saved', $p['props']['errors'] ?? null);

$p = submit('DELETE', '/sales/1');
check(($p['props']['sales']['total'] ?? 1) === 0 && (int) page('/')['props']['stockUnits'] === 12, 'deleting a sale puts stock back (12 units)');

$p = submit('POST', '/logout');
check($p['component'] === 'Auth/Login', 'sign out');
check(request('GET', '/products')['status'] === 302, 'pages are closed when signed out');
$p = submit('POST', '/login', ['email' => 'second@example.com', 'password' => 'wrong-password', 'remember' => false]);
check($p['component'] === 'Auth/Login' && isset($p['props']['errors']['email']), 'wrong password is refused');
$p = submit('POST', '/login', ['email' => 'second@example.com', 'password' => 'password456', 'remember' => false]);
check($p['component'] === 'Products/Index' && ($p['props']['auth']['user']['name'] ?? '') === 'Second Admin', 'second admin can sign in and lands on the page they asked for', $p['component']);
submit('POST', '/logout');

echo "\n$checks checks, $failures failed\n";
exit($failures ? 1 : 0);
