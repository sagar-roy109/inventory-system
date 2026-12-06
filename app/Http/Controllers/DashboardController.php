<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use App\Models\Product;
use App\Models\Sale;
use App\Services\ReportService;

class DashboardController extends Controller
{
    public function __invoke(ReportService $reports)
    {
        $today = now()->toDateString();
        $monthStart = now()->startOfMonth()->toDateString();
        $monthEnd = now()->endOfMonth()->toDateString();

        $daily = $reports->daily(now()->subDays(29)->toDateString(), $today);

        return Inertia::render('Dashboard', [
            'today' => $reports->summary($today, $today),
            'month' => $reports->summary($monthStart, $monthEnd),
            'monthLabel' => now()->format('F Y'),
            'chart' => [
                'labels' => array_map(fn ($r) => date('M j', strtotime($r['date'])), $daily),
                'sales' => array_column($daily, 'sales'),
                'expenses' => array_column($daily, 'expenses'),
            ],
            'top' => $reports->products($monthStart, $monthEnd)->take(5)->values(),
            'low' => Product::query()->whereColumn('stock', '<=', 'low_stock')->orderBy('stock')->limit(8)->get(),
            'lowCount' => Product::query()->whereColumn('stock', '<=', 'low_stock')->count(),
            'recent' => Sale::query()->withSum('items as units', 'qty')->latest('id')->limit(6)->get(),
            'stockValue' => (float) Product::query()->selectRaw('COALESCE(SUM(stock * cost_price),0) as v')->value('v'),
            'stockUnits' => (int) Product::query()->sum('stock'),
            'productCount' => Product::query()->count(),
        ]);
    }
}
