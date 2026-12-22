<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\AsCollection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $label
 * @property string $slug
 * @property string|null $description
 * @property \Illuminate\Support\Collection|null $pieces
 * @property int $sort_order
 * @property bool $is_published
 * @property \Illuminate\Support\Carbon|null $created_at
 * @property \Illuminate\Support\Carbon|null $updated_at
 */
class Season extends Model
{
    use HasFactory;

    protected $fillable = [
        'label',
        'slug',
        'description',
        'pieces',
        'sort_order',
        'is_published',
    ];

    protected $casts = [
        'pieces' => AsCollection::class,
        'sort_order' => 'integer',
        'is_published' => 'boolean',
    ];
}
