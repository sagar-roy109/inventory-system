<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Expense extends Model
{
    public const DEFAULT_CATEGORIES = [
        'Rent', 'Salaries', 'Utilities', 'Transport', 'Marketing', 'Packaging', 'Maintenance', 'Other',
    ];

    protected $fillable = ['spent_on', 'category', 'amount', 'payment_method', 'note', 'user_id'];

    protected function casts(): array
    {
        return ['amount' => 'float'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public static function categoryOptions(): array
    {
        $used = static::query()->distinct()->orderBy('category')->pluck('category')->all();

        return array_values(array_unique(array_merge($used, self::DEFAULT_CATEGORIES)));
    }
}
