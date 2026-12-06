<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SaleItem extends Model
{
    public $timestamps = false;

    protected $fillable = ['sale_id', 'product_id', 'qty', 'unit_price', 'unit_cost', 'line_total'];

    protected function casts(): array
    {
        return ['qty' => 'integer', 'unit_price' => 'float', 'unit_cost' => 'float', 'line_total' => 'float'];
    }

    public function product()
    {
        return $this->belongsTo(Product::class)->withTrashed();
    }
}
