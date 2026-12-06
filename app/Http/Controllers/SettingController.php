<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use App\Models\Setting;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    public function edit()
    {
        return Inertia::render('Settings/Edit', [
            'settings' => [
                'store_name' => setting('store_name', ''),
                'currency' => setting('currency', '$'),
                'timezone' => setting('timezone', 'UTC'),
            ],
            'timezones' => timezone_identifiers_list(),
        ]);
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'store_name' => ['required', 'string', 'max:100'],
            'currency' => ['required', 'string', 'max:6'],
            'timezone' => ['required', 'timezone'],
        ]);

        foreach ($data as $key => $value) {
            Setting::put($key, $value);
        }

        return back()->with('ok', 'Settings saved.');
    }
}
