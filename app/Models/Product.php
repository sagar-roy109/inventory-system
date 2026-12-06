<?php

namespace App\Models;

use App\Services\ImageOptimizer;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'name', 'sku', 'category_id', 'size', 'color',
        'cost_price', 'sale_price', 'stock', 'low_stock', 'image',
    ];

    protected $appends = ['image_url', 'thumb_url', 'variant', 'is_low'];

    protected function casts(): array
    {
        return [
            'cost_price' => 'float',
            'sale_price' => 'float',
            'stock' => 'integer',
            'low_stock' => 'integer',
        ];
    }

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function scopeSearch($query, ?string $term)
    {
        if ($term === null || $term === '') {
            return $query;
        }

        $like = '%'.$term.'%';

        return $query->where(function ($w) use ($like) {
            $w->where('name', 'like', $like)
                ->orWhere('sku', 'like', $like)
                ->orWhere('color', 'like', $like)
                ->orWhere('size', 'like', $like);
        });
    }

    public function getImageUrlAttribute(): ?string
    {
        return $this->image ? asset(ImageOptimizer::DIR.'/'.$this->image) : null;
    }

    public function getThumbUrlAttribute(): ?string
    {
        return $this->image ? asset(ImageOptimizer::DIR.'/'.ImageOptimizer::thumbName($this->image)) : null;
    }

    public function getVariantAttribute(): string
    {
        return implode(' · ', array_filter([$this->size, $this->color]));
    }

    public function getIsLowAttribute(): bool
    {
        return $this->stock <= $this->low_stock;
    }
}
