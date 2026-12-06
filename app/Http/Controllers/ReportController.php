<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use App\Models\Expense;
use App\Models\Purchase;
use App\Models\Sale;
use App\Services\ReportService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class ReportController extends Controller
{
    public function index(Request $request, ReportService $reports)
    {
        [$from, $to] = $this->range($request);

        if ($request->filled('export')) {
            return $this->export($request->input('export'), $from, $to, $reports);
        }

        $days = Carbon::parse($from)->diffInDays(Carbon::parse($to)) + 1;

        return Inertia::render('Reports/Index', [
            'from' => $from,
            'to' => $to,
            'summary' => $reports->summary($from, $to),
            // Day-by-day rows are skipped for very long ranges to keep the page light.
            'daily' => $days <= 92 ? array_reverse($reports->daily($from, $to)) : null,
            'products' => $reports->products($from, $to),
            'expenseCategories' => $reports->expenseCategories($from, $to),
            'presets' => [
                ['label' => 'Today', 'from' => now()->toDateString(), 'to' => now()->toDateString()],
                ['label' => 'Last 7 days', 'from' => now()->subDays(6)->toDateString(), 'to' => now()->toDateString()],
                ['label' => 'This month', 'from' => now()->startOfMonth()->toDateString(), 'to' => now()->endOfMonth()->toDateString()],
                ['label' => 'Last month', 'from' => now()->subMonthNoOverflow()->startOfMonth()->toDateString(), 'to' => now()->subMonthNoOverflow()->endOfMonth()->toDateString()],
                ['label' => 'This year', 'from' => now()->startOfYear()->toDateString(), 'to' => now()->endOfYear()->toDateString()],
            ],
        ]);
    }

    protected function range(Request $request): array
    {
        $valid = fn ($v) => is_string($v) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) && strtotime($v) !== false;

        $from = $valid($request->input('from')) ? $request->input('from') : now()->startOfMonth()->toDateString();
        $to = $valid($request->input('to')) ? $request->input('to') : now()->endOfMonth()->toDateString();

        return $from <= $to ? [$from, $to] : [$to, $from];
    }

    protected function export(string $type, string $from, string $to, ReportService $reports)
    {
        $type = in_array($type, ['sales', 'purchases', 'expenses', 'products'], true) ? $type : 'daily';

        $type = in_array($type, ['sales', 'purchases', 'expenses', 'products'], true) ? $type : 'daily';

        [$head, $rows] = match ($type) {
            'sales' => [
                ['Date', 'Sale #', 'Customer', 'Payment', 'Subtotal', 'Discount', 'Total', 'Cost', 'Profit', 'Recorded by', 'Note'],
                Sale::query()->with('user')->whereBetween('sold_on', [$from, $to])->orderBy('sold_on')->orderBy('id')->get()
                    ->map(fn ($s) => [substr($s->sold_on, 0, 10), $s->id, $s->customer, $s->payment_method, $s->subtotal, $s->discount, $s->total, $s->cost_total, $s->profit, $s->user?->name, $s->note]),
            ],
            'purchases' => [
                ['Date', 'Purchase #', 'Supplier', 'Payment', 'Total', 'Recorded by', 'Note'],
                Purchase::query()->with('user')->whereBetween('purchased_on', [$from, $to])->orderBy('purchased_on')->orderBy('id')->get()
                    ->map(fn ($p) => [substr($p->purchased_on, 0, 10), $p->id, $p->supplier, $p->payment_method, $p->total, $p->user?->name, $p->note]),
            ],
            'expenses' => [
                ['Date', 'Category', 'Payment', 'Amount', 'Recorded by', 'Note'],
                Expense::query()->with('user')->whereBetween('spent_on', [$from, $to])->orderBy('spent_on')->orderBy('id')->get()
                    ->map(fn ($e) => [substr($e->spent_on, 0, 10), $e->category, $e->payment_method, $e->amount, $e->user?->name, $e->note]),
            ],
            'products' => [
                ['Product', 'Size', 'Color', 'Units sold', 'Revenue', 'Profit'],
                $reports->products($from, $to)->map(fn ($p) => [$p['name'], $p['size'], $p['color'], $p['qty'], $p['revenue'], $p['profit']]),
            ],
            default => [
                ['Date', 'Sales', 'Purchases', 'Expenses', 'Profit'],
                collect($reports->daily($from, $to))->map(fn ($d) => array_values($d)),
            ],
        };

        $name = "{$type}_{$from}_to_{$to}.csv";

        return response()->streamDownload(function () use ($head, $rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // so Excel reads UTF-8 correctly
            fputcsv($out, $head);
            foreach ($rows as $row) {
                // Stop spreadsheet apps from treating typed text as a formula.
                fputcsv($out, array_map(fn ($v) => is_string($v) && ! is_numeric($v) && preg_match('/^[=+\-@]/', $v) ? "'".$v : $v, $row));
            }
            fclose($out);
        }, $name, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
