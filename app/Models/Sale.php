<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Sale extends Model
{
    protected $fillable = [
        'sold_on', 'customer', 'payment_method', 'subtotal', 'discount',
        'total', 'cost_total', 'note', 'user_id',
    ];

    protected $appends = ['profit'];

    protected function casts(): array
    {
        return ['subtotal' => 'float', 'discount' => 'float', 'total' => 'float', 'cost_total' => 'float'];
    }

    public function items()
    {
        return $this->hasMany(SaleItem::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function getProfitAttribute(): float
    {
        return $this->total - $this->cost_total;
    }
}
