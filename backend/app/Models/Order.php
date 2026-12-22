<?php declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    protected $fillable = [
        'order_number',
        'user_id',
        'guest_token',
        'email',
        'phone',
        'ship_first_name',
        'ship_last_name',
        'ship_company',
        'ship_address',
        'ship_city',
        'ship_state',
        'ship_country',
        'ship_postcode',
        'bill_first_name',
        'bill_last_name',
        'bill_company',
        'bill_address',
        'bill_city',
        'bill_state',
        'bill_country',
        'bill_postcode',
        'bill_phone',
        'subtotal',
        'shipping',
        'total',
        'payment_method',
        'payment_slip_path',
        'bank_transfer_details',
        'status',
        'order_notes',
        'paid_at',
        'shipped_at',
        'delivered_at',
        'cancelled_at',
    ];

    protected $casts = [
        'subtotal'             => 'int',
        'shipping'             => 'int',
        'total'                => 'int',
        'bank_transfer_details' => 'array',
        'paid_at'              => 'datetime',
        'shipped_at'           => 'datetime',
        'delivered_at'         => 'datetime',
        'cancelled_at'         => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }
}
