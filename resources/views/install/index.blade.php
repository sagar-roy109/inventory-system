@extends('layouts.guest')

@section('title', 'Install')
@section('width', 'wide')
@section('brand', 'Set up your store')

@section('content')
    @php
        $allOk = collect($checks)->every(fn ($c) => $c['ok']);
    @endphp

    <div class="card">
        <h2>1. Server check</h2>
        <ul class="checks">
            @foreach ($checks as $check)
                <li class="{{ $check['ok'] ? 'y' : 'n' }}">{{ $check['label'] }}</li>
            @endforeach
        </ul>
        @unless ($allOk)
            <p class="hint">Fix the items marked ✕ in your hosting panel (PHP extensions) or file manager (folder permissions 755 or 775), then reload this page.</p>
        @endunless
    </div>

    <form method="post" action="{{ url('install') }}" class="card">
        @csrf

        <fieldset>
            <legend>2. Your store</legend>
            <div class="grid g3">
                <div class="field">
                    <label for="store_name">Store name</label>
                    <input type="text" id="store_name" name="store_name" value="{{ old('store_name') }}" required maxlength="100">
                </div>
                <div class="field">
                    <label for="currency">Currency symbol</label>
                    <input type="text" id="currency" name="currency" value="{{ old('currency', '$') }}" required maxlength="6">
                </div>
                <div class="field">
                    <label for="timezone">Time zone</label>
                    <select id="timezone" name="timezone" data-guess-tz @if (old('timezone')) data-chosen="1" @endif>
                        @foreach ($timezones as $tz)
                            <option value="{{ $tz }}" @selected(old('timezone', 'UTC') === $tz)>{{ $tz }}</option>
                        @endforeach
                    </select>
                </div>
            </div>
        </fieldset>

        <hr>

        <fieldset>
            <legend>3. Database</legend>
            <div class="field">
                <label for="db_type">Where to keep the records</label>
                <select id="db_type" name="db_type" data-db-type>
                    @if ($drivers['mysql'])
                        <option value="mysql" @selected(old('db_type', 'mysql') === 'mysql')>MySQL / MariaDB (recommended on web hosting)</option>
                    @endif
                    @if ($drivers['sqlite'])
                        <option value="sqlite" @selected(old('db_type', $drivers['mysql'] ? 'mysql' : 'sqlite') === 'sqlite')>SQLite (no setup, a single file on the server)</option>
                    @endif
                </select>
            </div>
            <div data-mysql>
                <p class="hint" style="margin:0 0 12px">Create an empty database in your hosting panel first, then enter its details here, the same as when installing WordPress.</p>
                <div class="grid g2">
                    <div class="field">
                        <label for="db_name">Database name</label>
                        <input type="text" id="db_name" name="db_name" value="{{ old('db_name') }}">
                    </div>
                    <div class="field">
                        <label for="db_user">Database username</label>
                        <input type="text" id="db_user" name="db_user" value="{{ old('db_user') }}" autocomplete="off">
                    </div>
                    <div class="field">
                        <label for="db_pass">Database password</label>
                        <input type="password" id="db_pass" name="db_pass" autocomplete="new-password">
                    </div>
                    <div class="grid g2">
                        <div class="field">
                            <label for="db_host">Host</label>
                            <input type="text" id="db_host" name="db_host" value="{{ old('db_host', 'localhost') }}">
                        </div>
                        <div class="field">
                            <label for="db_port">Port</label>
                            <input type="number" id="db_port" name="db_port" value="{{ old('db_port', 3306) }}">
                        </div>
                    </div>
                </div>
            </div>
        </fieldset>

        <hr>

        <fieldset>
            <legend>4. First admin account</legend>
            <div class="grid g2">
                <div class="field">
                    <label for="admin_name">Your name</label>
                    <input type="text" id="admin_name" name="admin_name" value="{{ old('admin_name') }}" required maxlength="100">
                </div>
                <div class="field">
                    <label for="admin_email">Email (used to sign in)</label>
                    <input type="email" id="admin_email" name="admin_email" value="{{ old('admin_email') }}" required>
                </div>
                <div class="field">
                    <label for="admin_password">Password</label>
                    <input type="password" id="admin_password" name="admin_password" required minlength="8" autocomplete="new-password">
                    <div class="hint">At least 8 characters.</div>
                </div>
                <div class="field">
                    <label for="admin_password_confirmation">Repeat password</label>
                    <input type="password" id="admin_password_confirmation" name="admin_password_confirmation" required minlength="8" autocomplete="new-password">
                </div>
            </div>
            <p class="hint">You can add the other admins after installing, under Admins.</p>
        </fieldset>

        <button type="submit" class="btn primary" @disabled(! $allOk)>Install</button>
    </form>
@endsection
