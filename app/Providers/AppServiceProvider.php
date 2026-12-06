<?php

namespace App\Providers;

use Illuminate\Support\Facades\View;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        if (is_installed() && ($tz = setting('timezone')) && in_array($tz, timezone_identifiers_list(), true)) {
            config(['app.timezone' => $tz]);
            date_default_timezone_set($tz);
        }

        View::composer('layouts.*', function ($view) {
            $view->with('storeName', is_installed() ? setting('store_name', 'Clothing Store') : 'Clothing Store');
        });
    }
}
