<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    protected $fillable = [
        'slug',
        'category',
        'name',
        'description',
        'material',
        'size_fit',
        'shipping',
        'gender',
        'sizes',
        'images',
        'price',
        'old_price',
        'sale',
        'new_arrival',
        'featured',
        'sold_out',
    ];

    protected $casts = [
        'gender' => 'array',
        'sizes' => 'array',
        'images' => 'array',
        'price' => 'int',
        'old_price' => 'int',
        'sale' => 'bool',
        'new_arrival' => 'bool',
        'featured' => 'bool',
        'sold_out' => 'bool',
    ];

    public function cartItems(): HasMany
    {
        return $this->hasMany(CartItem::class);
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }
}
