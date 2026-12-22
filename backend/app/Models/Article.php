<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Article extends Model
{
    protected $fillable = [
        'slug',
        'title',
        'category',
        'featured',
        'excerpt',
        'author',
        'content',
        'cover_image',
        'hero_image',
        'published_at',
    ];

    protected $casts = [
        'author' => 'array',
        'content' => 'array',
        'featured' => 'bool',
        'published_at' => 'datetime',
    ];
}
