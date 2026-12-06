<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use App\Models\Expense;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\Sale;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    public function __invoke(Request $request)
    {
        $q = trim((string) $request->input('q'));

        if ($q === '') {
            return Inertia::render('Search', ['q' => $q, 'products' => [], 'sales' => [], 'purchases' => [], 'expenses' => []]);
        }

        $like = "%$q%";
        $byProduct = fn ($p) => $p->where('name', 'like', $like)->orWhere('sku', 'like', $like);
        $byId = fn ($w) => ctype_digit($q) ? $w->orWhere('id', (int) $q) : $w;

        return Inertia::render('Search', [
            'q' => $q,
            'products' => Product::query()->with('category')->search($q)->orderBy('name')->limit(20)->get(),
            'sales' => Sale::query()->withSum('items as units', 'qty')
                ->where(fn ($w) => $byId($w->where('customer', 'like', $like)->orWhere('note', 'like', $like)->orWhereHas('items.product', $byProduct)))
                ->orderByDesc('sold_on')->orderByDesc('id')->limit(20)->get(),
            'purchases' => Purchase::query()->withSum('items as units', 'qty')
                ->where(fn ($w) => $byId($w->where('supplier', 'like', $like)->orWhere('note', 'like', $like)->orWhereHas('items.product', $byProduct)))
                ->orderByDesc('purchased_on')->orderByDesc('id')->limit(20)->get(),
            'expenses' => Expense::query()
                ->where(fn ($w) => $w->where('category', 'like', $like)->orWhere('note', 'like', $like))
                ->orderByDesc('spent_on')->limit(20)->get(),
        ]);
    }
}
