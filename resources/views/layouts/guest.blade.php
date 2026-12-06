<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="robots" content="noindex, nofollow">
    <title>@yield('title') · {{ $storeName }}</title>
    <link rel="stylesheet" href="{{ asset('assets/app.css') }}?v=1">
</head>
<body>
<div class="guest @yield('width')">
    <div class="brand">@yield('brand', $storeName)</div>

    @if ($errors->any())
        <div class="flash err" role="alert">
            <ul>
                @foreach ($errors->all() as $error)
                    <li>{{ $error }}</li>
                @endforeach
            </ul>
        </div>
    @endif

    @yield('content')
</div>
<script src="{{ asset('assets/app.js') }}?v=1" defer></script>
</body>
</html>
