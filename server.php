<?php

/*
 * Router for PHP's built-in web server, for trying the app on your own computer:
 *
 *     composer serve        (or: php -S 127.0.0.1:8000 -t public server.php)
 *
 * Not used on real hosting, where Apache / LiteSpeed reads the .htaccess files.
 */
$path = urldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');

if ($path !== '/' && is_file(__DIR__.'/public'.$path)) {
    return false;
}

require __DIR__.'/public/index.php';
