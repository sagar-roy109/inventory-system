<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use App\Models\Product;
use App\Models\Sale;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SaleController extends Controller
{
    public function index(Request $request)
    {
        $q = trim((string) $request->input('q'));

        $query = Sale::query()
            ->when($q !== '', function ($query) use ($q) {
                $query->where(function ($w) use ($q) {
                    $w->where('customer', 'like', "%$q%")
                        ->orWhere('note', 'like', "%$q%")
                        ->orWhereHas('items.product', fn ($p) => $p->where('name', 'like', "%$q%")->orWhere('sku', 'like', "%$q%"));
                    if (ctype_digit($q)) {
                        $w->orWhere('id', (int) $q);
                    }
                });
            })
            ->when(in_array($request->input('method'), ['cash', 'card'], true), fn ($x) => $x->where('payment_method', $request->input('method')))
            ->when($request->filled('from'), fn ($x) => $x->where('sold_on', '>=', $request->input('from')))
            ->when($request->filled('to'), fn ($x) => $x->where('sold_on', '<=', $request->input('to')));

        return Inertia::render('Sales/Index', [
            'filters' => $request->only(['q', 'method', 'from', 'to']),
            'total' => (float) (clone $query)->sum('total'),
            'sales' => $query->with('user:id,name')->withSum('items as units', 'qty')
                ->orderByDesc('sold_on')->orderByDesc('id')->paginate(25)->withQueryString(),
        ]);
    }

    public function create()
    {
        return Inertia::render('Sales/Create');
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'sold_on' => ['required', 'date_format:Y-m-d'],
            'customer' => ['nullable', 'string', 'max:190'],
            'payment_method' => ['required', 'in:cash,card'],
            'discount' => ['nullable', 'numeric', 'min:0'],
            'note' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.qty' => ['required', 'integer', 'min:1'],
            'items.*.price' => ['required', 'numeric', 'min:0'],
        ], ['items.required' => 'Add at least one product to the sale.']);

        $sale = DB::transaction(function () use ($data, $request) {
            $sale = Sale::query()->create([
                'sold_on' => $data['sold_on'],
                'customer' => $data['customer'] ?? null,
                'payment_method' => $data['payment_method'],
                'note' => $data['note'] ?? null,
                'user_id' => $request->user()->id,
            ]);

            $subtotal = 0;
            $cost = 0;

            foreach ($data['items'] as $row) {
                $product = Product::query()->lockForUpdate()->findOrFail($row['product_id']);
                $qty = (int) $row['qty'];

                if ($qty > $product->stock) {
                    throw ValidationException::withMessages([
                        'items' => "Only {$product->stock} of \"{$product->name}\" in stock.",
                    ]);
                }

                $line = round($qty * (float) $row['price'], 2);
                $sale->items()->create([
                    'product_id' => $product->id,
                    'qty' => $qty,
                    'unit_price' => $row['price'],
                    'unit_cost' => $product->cost_price,
                    'line_total' => $line,
                ]);

                $product->decrement('stock', $qty);
                $subtotal += $line;
                $cost += $qty * $product->cost_price;
            }

            $discount = min((float) ($data['discount'] ?? 0), $subtotal);
            $sale->update([
                'subtotal' => $subtotal,
                'discount' => $discount,
                'total' => $subtotal - $discount,
                'cost_total' => round($cost, 2),
            ]);

            return $sale;
        });

        return redirect()->route('sales.index')->with('ok', 'Sale #'.$sale->id.' recorded: '.money($sale->total).' ('.$sale->payment_method.').');
    }

    public function show(Sale $sale)
    {
        return Inertia::render('Sales/Show', ['sale' => $sale->load('items.product', 'user:id,name')]);
    }

    public function destroy(Sale $sale)
    {
        DB::transaction(function () use ($sale) {
            foreach ($sale->items as $item) {
                Product::withTrashed()->whereKey($item->product_id)->increment('stock', $item->qty);
            }
            $sale->delete();
        });

        return redirect()->route('sales.index')->with('ok', 'Sale deleted and stock put back.');
    }
}
