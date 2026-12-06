<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use App\Models\Expense;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    public function index(Request $request)
    {
        return $this->listing($request, null);
    }

    protected function listing(Request $request, ?Expense $editing)
    {
        $q = trim((string) $request->input('q'));

        $query = Expense::query()
            ->when($q !== '', fn ($x) => $x->where(fn ($w) => $w->where('category', 'like', "%$q%")->orWhere('note', 'like', "%$q%")))
            ->when($request->filled('category'), fn ($x) => $x->where('category', $request->input('category')))
            ->when(in_array($request->input('method'), ['cash', 'card'], true), fn ($x) => $x->where('payment_method', $request->input('method')))
            ->when($request->filled('from'), fn ($x) => $x->where('spent_on', '>=', $request->input('from')))
            ->when($request->filled('to'), fn ($x) => $x->where('spent_on', '<=', $request->input('to')));

        return Inertia::render('Expenses/Index', [
            'filters' => $request->only(['q', 'category', 'method', 'from', 'to']),
            'total' => (float) (clone $query)->sum('amount'),
            'expenses' => $query->with('user:id,name')->orderByDesc('spent_on')->orderByDesc('id')->paginate(25)->withQueryString(),
            'categories' => Expense::categoryOptions(),
            'editing' => $editing,
        ]);
    }

    public function store(Request $request)
    {
        Expense::query()->create($this->validated($request) + ['user_id' => $request->user()->id]);

        return redirect()->route('expenses.index')->with('ok', 'Expense recorded.');
    }

    public function edit(Request $request, Expense $expense)
    {
        return $this->listing($request, $expense);
    }

    public function update(Request $request, Expense $expense)
    {
        $expense->update($this->validated($request));

        return redirect()->route('expenses.index')->with('ok', 'Expense updated.');
    }

    public function destroy(Expense $expense)
    {
        $expense->delete();

        return redirect()->route('expenses.index')->with('ok', 'Expense deleted.');
    }

    protected function validated(Request $request): array
    {
        return $request->validate([
            'spent_on' => ['required', 'date_format:Y-m-d'],
            'category' => ['required', 'string', 'max:100'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'payment_method' => ['required', 'in:cash,card'],
            'note' => ['nullable', 'string', 'max:1000'],
        ]);
    }
}
