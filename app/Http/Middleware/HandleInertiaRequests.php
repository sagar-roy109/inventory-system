<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    /** Data every React page receives. */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'auth' => fn () => [
                'user' => $user ? ['id' => $user->id, 'name' => $user->name, 'email' => $user->email] : null,
            ],
            'store' => fn () => [
                'name' => is_installed() ? setting('store_name', 'Clothing Store') : 'Clothing Store',
                'currency' => is_installed() ? setting('currency', '$') : '$',
            ],
            // Named todayDate because the dashboard has its own "today" figures.
            'todayDate' => fn () => now()->toDateString(),
            'flash' => fn () => ['ok' => $request->session()->get('ok')],
        ];
    }
}
