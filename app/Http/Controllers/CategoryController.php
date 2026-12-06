<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use App\Models\Category;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    public function index()
    {
        return Inertia::render('Categories/Index', [
            'categories' => Category::query()->withCount('products')->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request)
    {
        Category::query()->create($request->validate(['name' => ['required', 'string', 'max:100', 'unique:categories,name']]));

        return back()->with('ok', 'Category added.');
    }

    public function update(Request $request, Category $category)
    {
        $category->update($request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:categories,name,'.$category->id],
        ]));

        return back()->with('ok', 'Category renamed.');
    }

    public function destroy(Category $category)
    {
        $category->delete();

        return back()->with('ok', 'Category deleted. Its products are now uncategorized.');
    }
}
