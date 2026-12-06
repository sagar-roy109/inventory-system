<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use App\Models\Category;
use App\Models\Product;
use App\Services\ImageOptimizer;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index(Request $request)
    {
        $products = Product::query()->with('category')
            ->search($request->input('q'))
            ->when($request->filled('category'), fn ($q) => $q->where('category_id', $request->integer('category')))
            ->when($request->input('stock') === 'low', fn ($q) => $q->whereColumn('stock', '<=', 'low_stock'))
            ->when($request->input('stock') === 'out', fn ($q) => $q->where('stock', '<=', 0))
            ->orderBy('name')
            ->paginate(25)->withQueryString();

        return Inertia::render('Products/Index', [
            'filters' => $request->only(['q', 'category', 'stock']),
            'products' => $products,
            'categories' => Category::query()->orderBy('name')->get(),
        ]);
    }

    public function create()
    {
        return Inertia::render('Products/Form', [
            'product' => null,
            'categories' => Category::query()->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request)
    {
        $product = Product::query()->create($this->validated($request));

        return redirect()->route('products.index')->with('ok', $product->name.' added.');
    }

    public function edit(Product $product)
    {
        return Inertia::render('Products/Form', [
            'product' => $product,
            'categories' => Category::query()->orderBy('name')->get(),
        ]);
    }

    public function update(Request $request, Product $product)
    {
        $data = $this->validated($request, $product);
        $old = $product->image;

        $product->update($data);

        if ($old && $old !== $product->image) {
            ImageOptimizer::delete($old);
        }

        return redirect()->route('products.index')->with('ok', $product->name.' updated.');
    }

    public function destroy(Product $product)
    {
        // Soft delete: past sales and purchases keep showing the product name.
        ImageOptimizer::delete($product->image);
        $product->update(['sku' => null, 'image' => null]);
        $product->delete();

        return redirect()->route('products.index')->with('ok', $product->name.' deleted.');
    }

    /** AJAX: receive a photo, optimize it, return its file name. */
    public function uploadImage(Request $request, ImageOptimizer $optimizer)
    {
        $request->validate([
            'image' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,gif', 'max:12288'],
        ]);

        try {
            $result = $optimizer->store($request->file('image'));
        } catch (\Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json([
            'name' => $result['name'],
            'url' => asset(ImageOptimizer::DIR.'/'.$result['name']),
            'before' => $result['before'],
            'after' => $result['after'],
        ]);
    }

    /** AJAX: product picker used on the sale and purchase screens. */
    public function lookup(Request $request)
    {
        $products = Product::query()->search($request->input('q'))->orderBy('name')->limit(12)->get();

        return response()->json($products->map(fn (Product $p) => self::forPicker($p))->values());
    }

    public static function forPicker(Product $p): array
    {
        return [
            'id' => $p->id,
            'name' => $p->name,
            'meta' => implode(' · ', array_filter([$p->sku, $p->size, $p->color])),
            'stock' => $p->stock,
            'cost' => $p->cost_price,
            'price' => $p->sale_price,
            'thumb' => $p->thumb_url,
        ];
    }

    protected function validated(Request $request, ?Product $product = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:190'],
            'sku' => ['nullable', 'string', 'max:100', Rule::unique('products', 'sku')->ignore($product?->id)],
            'category_id' => ['nullable', 'exists:categories,id'],
            'size' => ['nullable', 'string', 'max:50'],
            'color' => ['nullable', 'string', 'max:50'],
            'cost_price' => ['required', 'numeric', 'min:0'],
            'sale_price' => ['required', 'numeric', 'min:0'],
            'stock' => ['required', 'integer', 'min:0'],
            'low_stock' => ['required', 'integer', 'min:0'],
            'image' => ['nullable', 'string', 'regex:'.ImageOptimizer::NAME_PATTERN],
        ]);

        if (! empty($data['image']) && ! ImageOptimizer::exists($data['image'])) {
            $data['image'] = null;
        }

        return $data;
    }
}
