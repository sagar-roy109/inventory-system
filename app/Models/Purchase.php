<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Purchase extends Model
{
    protected $fillable = ['purchased_on', 'supplier', 'payment_method', 'total', 'note', 'user_id'];

    protected function casts(): array
    {
        return ['total' => 'float'];
    }

    public function items()
    {
        return $this->hasMany(PurchaseItem::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
