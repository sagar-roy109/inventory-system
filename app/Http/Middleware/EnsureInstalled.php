<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class EnsureInstalled
{
    public function handle(Request $request, Closure $next)
    {
        $onInstaller = $request->is('install');

        if (! is_installed() && ! $onInstaller) {
            return redirect()->to(url('install'));
        }

        if (is_installed() && $onInstaller) {
            return redirect()->route('login');
        }

        return $next($request);
    }
}
