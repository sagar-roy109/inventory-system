<?php

use App\Models\Setting;
use Illuminate\Support\Carbon;

if (! function_exists('is_installed')) {
    function is_installed(): bool
    {
        return file_exists(storage_path('installed'));
    }
}

if (! function_exists('setting')) {
    function setting(string $key, mixed $default = null): mixed
    {
        return Setting::get($key, $default);
    }
}

if (! function_exists('money')) {
    function money(mixed $amount): string
    {
        $amount = (float) $amount;

        return ($amount < 0 ? '-' : '').setting('currency', '$').number_format(abs($amount), 2);
    }
}

if (! function_exists('fdate')) {
    function fdate(?string $date): string
    {
        return $date ? Carbon::parse($date)->format('M j, Y') : '';
    }
}
