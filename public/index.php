<?php

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

/*
|--------------------------------------------------------------------------
| First-run checks (so the installer works without a terminal)
|--------------------------------------------------------------------------
*/
$root = dirname(__DIR__);

$halt = function (string $title, string $body) {
    http_response_code(500);
    echo '<!doctype html><meta charset="utf-8"><title>'.$title.'</title>'
        .'<body style="font-family:system-ui,sans-serif;max-width:560px;margin:12vh auto;padding:0 20px;line-height:1.6;color:#222">'
        .'<h1 style="font-size:22px">'.$title.'</h1>'.$body.'</body>';
    exit;
};

if (version_compare(PHP_VERSION, '8.2.0', '<')) {
    $halt('PHP 8.2 or newer is required', '<p>This server runs PHP '.PHP_VERSION.'. Switch the PHP version in your hosting panel, then reload.</p>');
}

if (! file_exists($root.'/vendor/autoload.php')) {
    $halt('One step left: the "vendor" folder is missing', '<p>Run <code>composer install --no-dev</code> in the project folder (on the server, or on your computer and then upload the <code>vendor</code> folder). Then reload this page.</p>');
}

if (! file_exists($root.'/.env')) {
    $example = @file_get_contents($root.'/.env.example');
    $key = 'base64:'.base64_encode(random_bytes(32));
    $written = $example !== false
        && @file_put_contents($root.'/.env', preg_replace('/^APP_KEY=.*$/m', 'APP_KEY='.$key, $example)) !== false;

    if (! $written) {
        $halt('The project folder is not writable', '<p>The installer could not create the <code>.env</code> file. Make the project folder writable by the web server (or copy <code>.env.example</code> to <code>.env</code> yourself), then reload.</p>');
    }
}

// A hand-copied .env with an empty APP_KEY gets a key too.
$env = (string) @file_get_contents($root.'/.env');
if (preg_match('/^APP_KEY=\s*$/m', $env)) {
    @file_put_contents($root.'/.env', preg_replace('/^APP_KEY=\s*$/m', 'APP_KEY=base64:'.base64_encode(random_bytes(32)), $env));
}

// Determine if the application is in maintenance mode...
if (file_exists($maintenance = $root.'/storage/framework/maintenance.php')) {
    require $maintenance;
}

require $root.'/vendor/autoload.php';

/** @var Application $app */
$app = require_once $root.'/bootstrap/app.php';

$app->handleRequest(Request::capture());
