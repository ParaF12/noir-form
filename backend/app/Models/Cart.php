<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Cart extends Model
{
    protected $fillable = [
        'user_id',
        'guest_token',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(CartItem::class);
    }

    public function getTotalItemsAttribute(): int
    {
        return (int) $this->items()->sum('quantity');
    }

    public static function findOrCreateForGuest($user, ?string $guestToken, bool $create = true): ?self
    {
        if ($user) {
            return $create
                ? self::query()->firstOrCreate(['user_id' => $user->id], ['user_id' => $user->id])
                : self::query()->where('user_id', $user->id)->first();
        }
        $token = $guestToken ?: (string) Str::uuid();
        return $create
            ? self::query()->firstOrCreate(['guest_token' => $token], ['guest_token' => $token])
            : self::query()->where('guest_token', $token)->first();
    }
}
