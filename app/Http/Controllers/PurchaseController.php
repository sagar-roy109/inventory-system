<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use App\Models\Product;
use App\Models\Purchase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PurchaseController extends Controller
{
    public function index(Request $request)
    {
        $q = trim((string) $request->input('q'));

        $query = Purchase::query()
            ->when($q !== '', function ($query) use ($q) {
                $query->where(function ($w) use ($q) {
                    $w->where('supplier', 'like', "%$q%")
                        ->orWhere('note', 'like', "%$q%")
                        ->orWhereHas('items.product', fn ($p) => $p->where('name', 'like', "%$q%")->orWhere('sku', 'like', "%$q%"));
                    if (ctype_digit($q)) {
                        $w->orWhere('id', (int) $q);
                    }
                });
            })
            ->when(in_array($request->input('method'), ['cash', 'card'], true), fn ($x) => $x->where('payment_method', $request->input('method')))
            ->when($request->filled('from'), fn ($x) => $x->where('purchased_on', '>=', $request->input('from')))
            ->when($request->filled('to'), fn ($x) => $x->where('purchased_on', '<=', $request->input('to')));

        return Inertia::render('Purchases/Index', [
            'filters' => $request->only(['q', 'method', 'from', 'to']),
            'total' => (float) (clone $query)->sum('total'),
            'purchases' => $query->with('user:id,name')->withSum('items as units', 'qty')
                ->orderByDesc('purchased_on')->orderByDesc('id')->paginate(25)->withQueryString(),
        ]);
    }

    public function create()
    {
        return Inertia::render('Purchases/Create');
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'purchased_on' => ['required', 'date_format:Y-m-d'],
            'supplier' => ['nullable', 'string', 'max:190'],
            'payment_method' => ['required', 'in:cash,card'],
            'note' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.qty' => ['required', 'integer', 'min:1'],
            'items.*.price' => ['required', 'numeric', 'min:0'],
        ], ['items.required' => 'Add at least one product to the purchase.']);

        $purchase = DB::transaction(function () use ($data, $request) {
            $purchase = Purchase::query()->create([
                'purchased_on' => $data['purchased_on'],
                'supplier' => $data['supplier'] ?? null,
                'payment_method' => $data['payment_method'],
                'note' => $data['note'] ?? null,
                'user_id' => $request->user()->id,
            ]);

            $total = 0;

            foreach ($data['items'] as $row) {
                $product = Product::query()->lockForUpdate()->findOrFail($row['product_id']);
                $qty = (int) $row['qty'];
                $line = round($qty * (float) $row['price'], 2);

                $purchase->items()->create([
                    'product_id' => $product->id,
                    'qty' => $qty,
                    'unit_cost' => $row['price'],
                    'line_total' => $line,
                ]);

                // Stock goes up; the product's cost follows the latest buying price.
                $product->update(['stock' => $product->stock + $qty, 'cost_price' => $row['price']]);
                $total += $line;
            }

            $purchase->update(['total' => $total]);

            return $purchase;
        });

        return redirect()->route('purchases.index')->with('ok', 'Purchase #'.$purchase->id.' recorded: '.money($purchase->total).'. Stock updated.');
    }

    public function show(Purchase $purchase)
    {
        return Inertia::render('Purchases/Show', ['purchase' => $purchase->load('items.product', 'user:id,name')]);
    }

    public function destroy(Purchase $purchase)
    {
        DB::transaction(function () use ($purchase) {
            foreach ($purchase->items as $item) {
                Product::withTrashed()->whereKey($item->product_id)->decrement('stock', $item->qty);
            }
            $purchase->delete();
        });

        return redirect()->route('purchases.index')->with('ok', 'Purchase deleted and stock taken back out.');
    }
}
