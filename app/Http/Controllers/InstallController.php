<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class InstallController extends Controller
{
    public function show()
    {
        return view('install.index', [
            'checks' => $this->checks(),
            'timezones' => timezone_identifiers_list(),
            'drivers' => [
                'mysql' => extension_loaded('pdo_mysql'),
                'sqlite' => extension_loaded('pdo_sqlite'),
            ],
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'store_name' => ['required', 'string', 'max:100'],
            'currency' => ['required', 'string', 'max:6'],
            'timezone' => ['required', 'timezone'],
            'db_type' => ['required', 'in:mysql,sqlite'],
            'db_host' => ['required_if:db_type,mysql', 'nullable', 'string', 'max:255'],
            'db_port' => ['nullable', 'integer'],
            'db_name' => ['required_if:db_type,mysql', 'nullable', 'string', 'max:255'],
            'db_user' => ['required_if:db_type,mysql', 'nullable', 'string', 'max:255'],
            'db_pass' => ['nullable', 'string', 'max:255'],
            'admin_name' => ['required', 'string', 'max:100'],
            'admin_email' => ['required', 'email', 'max:190'],
            'admin_password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        foreach ($this->checks() as $check) {
            if (! $check['ok']) {
                return back()->withInput()->withErrors(['install' => 'Fix this first: '.$check['label'].'.']);
            }
        }

        // 1. Point Laravel at the chosen database for this request.
        if ($data['db_type'] === 'sqlite') {
            $file = database_path('database.sqlite');
            if (! file_exists($file) && @file_put_contents($file, '') === false) {
                return back()->withInput()->withErrors(['install' => 'Could not create database/database.sqlite. Make the "database" folder writable.']);
            }
            config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => $file]);
        } else {
            config([
                'database.default' => 'mysql',
                'database.connections.mysql.host' => $data['db_host'],
                'database.connections.mysql.port' => $data['db_port'] ?: 3306,
                'database.connections.mysql.database' => $data['db_name'],
                'database.connections.mysql.username' => $data['db_user'],
                'database.connections.mysql.password' => $data['db_pass'] ?? '',
            ]);
        }

        DB::purge();

        try {
            DB::connection()->getPdo();
        } catch (\Throwable $e) {
            return back()->withInput()->withErrors(['install' => 'Could not connect to the database: '.$e->getMessage()]);
        }

        // 2. Create the tables.
        try {
            Artisan::call('migrate', ['--force' => true]);
        } catch (\Throwable $e) {
            return back()->withInput()->withErrors(['install' => 'Could not create the tables: '.$e->getMessage()]);
        }

        // 3. Store settings and the first admin.
        Setting::put('store_name', $data['store_name']);
        Setting::put('currency', $data['currency']);
        Setting::put('timezone', $data['timezone']);

        $admin = User::query()->updateOrCreate(
            ['email' => strtolower($data['admin_email'])],
            ['name' => $data['admin_name'], 'password' => $data['admin_password']]
        );

        // 4. Remember the database details for every later request.
        // APP_NAME is left alone on purpose: the login cookie is named after it, so changing it
        // here would sign the new admin straight out again. The store name lives in Settings.
        $env = [
            'APP_URL' => $request->root(),
            'DB_CONNECTION' => $data['db_type'],
        ];

        if ($data['db_type'] === 'sqlite') {
            $env += ['DB_HOST' => null, 'DB_PORT' => null, 'DB_DATABASE' => null, 'DB_USERNAME' => null, 'DB_PASSWORD' => null];
        } else {
            $env += [
                'DB_HOST' => $data['db_host'],
                'DB_PORT' => $data['db_port'] ?: 3306,
                'DB_DATABASE' => $data['db_name'],
                'DB_USERNAME' => $data['db_user'],
                'DB_PASSWORD' => $data['db_pass'] ?? '',
            ];
        }

        if (! $this->writeEnv($env)) {
            return back()->withInput()->withErrors(['install' => 'Could not write the .env file. Make it writable and try again.']);
        }

        file_put_contents(storage_path('installed'), date('c'));

        Auth::login($admin);
        $request->session()->regenerate();

        return redirect()->route('dashboard')->with('ok', 'Installed. Welcome to '.$data['store_name'].'!');
    }

    protected function checks(): array
    {
        $writable = fn (string $path) => is_writable($path);

        return [
            ['label' => 'PHP 8.2 or newer (found '.PHP_VERSION.')', 'ok' => version_compare(PHP_VERSION, '8.2.0', '>=')],
            ['label' => 'PDO database extension (MySQL or SQLite)', 'ok' => extension_loaded('pdo_mysql') || extension_loaded('pdo_sqlite')],
            ['label' => 'GD extension (for image optimizing)', 'ok' => extension_loaded('gd')],
            ['label' => 'Mbstring extension', 'ok' => extension_loaded('mbstring')],
            ['label' => 'OpenSSL extension', 'ok' => extension_loaded('openssl')],
            ['label' => 'Fileinfo extension', 'ok' => extension_loaded('fileinfo')],
            ['label' => '"storage" folder is writable', 'ok' => $writable(storage_path()) && $writable(storage_path('framework/sessions'))],
            ['label' => '"bootstrap/cache" folder is writable', 'ok' => $writable(base_path('bootstrap/cache'))],
            ['label' => '"public/uploads/products" folder is writable', 'ok' => $writable(public_path('uploads/products'))],
            ['label' => '".env" file is writable', 'ok' => $writable(base_path('.env'))],
        ];
    }

    /** Set (or with null, remove) keys in the .env file. */
    protected function writeEnv(array $values): bool
    {
        $path = base_path('.env');
        $env = (string) @file_get_contents($path);

        foreach ($values as $key => $value) {
            $pattern = '/^'.preg_quote($key, '/').'=.*$/m';

            if ($value === null) {
                $env = preg_replace('/^'.preg_quote($key, '/').'=.*\R?/m', '', $env);

                continue;
            }

            $line = $key.'="'.addcslashes((string) $value, '\\"$').'"';

            $env = preg_match($pattern, $env)
                ? preg_replace_callback($pattern, fn () => $line, $env, 1)
                : rtrim($env)."\n".$line."\n";
        }

        return @file_put_contents($path, $env) !== false;
    }
}
