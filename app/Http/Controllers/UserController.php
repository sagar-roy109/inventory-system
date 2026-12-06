<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index()
    {
        return Inertia::render('Users/Index', ['users' => User::query()->orderBy('name')->get(['id', 'name', 'email', 'created_at'])]);
    }

    public function create()
    {
        return Inertia::render('Users/Form', ['user' => null]);
    }

    public function store(Request $request)
    {
        $user = User::query()->create($this->validated($request));

        return redirect()->route('users.index')->with('ok', $user->name.' can now sign in.');
    }

    public function edit(User $user)
    {
        return Inertia::render('Users/Form', ['user' => $user->only(['id', 'name', 'email'])]);
    }

    public function update(Request $request, User $user)
    {
        $data = $this->validated($request, $user);

        if (empty($data['password'])) {
            unset($data['password']);
        }

        $user->update($data);

        return redirect()->route('users.index')->with('ok', $user->name.' updated.');
    }

    public function destroy(Request $request, User $user)
    {
        if ($user->is($request->user())) {
            return back()->withErrors(['user' => 'You cannot delete your own account while signed in.']);
        }

        $user->delete();

        return back()->with('ok', $user->name.' removed. Their past records are kept.');
    }

    protected function validated(Request $request, ?User $user = null): array
    {
        $request->merge(['email' => strtolower((string) $request->input('email'))]);

        return $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:190', Rule::unique('users', 'email')->ignore($user?->id)],
            'password' => [$user ? 'nullable' : 'required', 'string', 'min:8', 'confirmed'],
        ]);
    }
}
