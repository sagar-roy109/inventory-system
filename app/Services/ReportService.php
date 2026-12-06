<?php

namespace App\Services;

use App\Models\Expense;
use App\Models\Purchase;
use App\Models\Sale;
use App\Models\SaleItem;
use Carbon\CarbonPeriod;
use Illuminate\Support\Collection;

class ReportService
{
    /** Totals for a date range (both dates inclusive, Y-m-d). */
    public function summary(string $from, string $to): array
    {
        $sales = Sale::query()->whereBetween('sold_on', [$from, $to])
            ->selectRaw('COUNT(*) as c, COALESCE(SUM(total),0) as total, COALESCE(SUM(cost_total),0) as cost, COALESCE(SUM(discount),0) as discount')
            ->first();

        $purchases = Purchase::query()->whereBetween('purchased_on', [$from, $to])
            ->selectRaw('COUNT(*) as c, COALESCE(SUM(total),0) as total')->first();

        $expenses = Expense::query()->whereBetween('spent_on', [$from, $to])
            ->selectRaw('COUNT(*) as c, COALESCE(SUM(amount),0) as total')->first();

        $bySale = Sale::query()->whereBetween('sold_on', [$from, $to])
            ->groupBy('payment_method')->selectRaw('payment_method, SUM(total) as t')->pluck('t', 'payment_method');
        $byPurchase = Purchase::query()->whereBetween('purchased_on', [$from, $to])
            ->groupBy('payment_method')->selectRaw('payment_method, SUM(total) as t')->pluck('t', 'payment_method');
        $byExpense = Expense::query()->whereBetween('spent_on', [$from, $to])
            ->groupBy('payment_method')->selectRaw('payment_method, SUM(amount) as t')->pluck('t', 'payment_method');

        $methods = [];
        foreach (['cash', 'card'] as $m) {
            $methods[$m] = [
                'sales' => (float) ($bySale[$m] ?? 0),
                'purchases' => (float) ($byPurchase[$m] ?? 0),
                'expenses' => (float) ($byExpense[$m] ?? 0),
            ];
            $methods[$m]['net'] = $methods[$m]['sales'] - $methods[$m]['purchases'] - $methods[$m]['expenses'];
        }

        $revenue = (float) $sales->total;
        $cogs = (float) $sales->cost;
        $spent = (float) $expenses->total;
        $bought = (float) $purchases->total;

        return [
            'sales' => $revenue,
            'sales_count' => (int) $sales->c,
            'discount' => (float) $sales->discount,
            'cogs' => $cogs,
            'gross' => $revenue - $cogs,
            'expenses' => $spent,
            'expenses_count' => (int) $expenses->c,
            'net' => $revenue - $cogs - $spent,
            'purchases' => $bought,
            'purchases_count' => (int) $purchases->c,
            'cashflow' => $revenue - $bought - $spent,
            'methods' => $methods,
        ];
    }

    /** One row per day in the range. */
    public function daily(string $from, string $to): array
    {
        $sales = Sale::query()->whereBetween('sold_on', [$from, $to])->groupBy('sold_on')
            ->selectRaw('sold_on as d, SUM(total) as t, SUM(cost_total) as c')->get()->keyBy(fn ($r) => substr((string) $r->d, 0, 10));
        $purchases = Purchase::query()->whereBetween('purchased_on', [$from, $to])->groupBy('purchased_on')
            ->selectRaw('purchased_on as d, SUM(total) as t')->get()->keyBy(fn ($r) => substr((string) $r->d, 0, 10));
        $expenses = Expense::query()->whereBetween('spent_on', [$from, $to])->groupBy('spent_on')
            ->selectRaw('spent_on as d, SUM(amount) as t')->get()->keyBy(fn ($r) => substr((string) $r->d, 0, 10));

        $rows = [];
        foreach (CarbonPeriod::create($from, $to) as $day) {
            $key = $day->toDateString();
            $s = (float) ($sales[$key]->t ?? 0);
            $c = (float) ($sales[$key]->c ?? 0);
            $e = (float) ($expenses[$key]->t ?? 0);
            $rows[] = [
                'date' => $key,
                'sales' => $s,
                'purchases' => (float) ($purchases[$key]->t ?? 0),
                'expenses' => $e,
                'profit' => $s - $c - $e,
            ];
        }

        return $rows;
    }

    /** Units, revenue and profit per product, best sellers first. */
    public function products(string $from, string $to): Collection
    {
        return SaleItem::query()
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->join('products', 'products.id', '=', 'sale_items.product_id')
            ->whereBetween('sales.sold_on', [$from, $to])
            ->groupBy('products.id', 'products.name', 'products.size', 'products.color')
            ->selectRaw('products.id, products.name, products.size, products.color, SUM(sale_items.qty) as qty, SUM(sale_items.line_total) as revenue, SUM(sale_items.qty * (sale_items.unit_price - sale_items.unit_cost)) as profit')
            ->orderByDesc('qty')
            ->get()
            ->map(fn ($r) => [
                'id' => (int) $r->id,
                'name' => $r->name,
                'variant' => implode(' · ', array_filter([$r->size, $r->color])),
                'size' => $r->size,
                'color' => $r->color,
                'qty' => (int) $r->qty,
                'revenue' => (float) $r->revenue,
                'profit' => (float) $r->profit,
            ])->values();
    }

    public function expenseCategories(string $from, string $to): Collection
    {
        return Expense::query()->whereBetween('spent_on', [$from, $to])
            ->groupBy('category')->selectRaw('category, COUNT(*) as c, SUM(amount) as total')
            ->orderByDesc('total')->get()
            ->map(fn ($r) => ['category' => $r->category, 'count' => (int) $r->c, 'total' => (float) $r->total])->values();
    }
}
