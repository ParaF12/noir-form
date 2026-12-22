<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\SiteConfig;
use Illuminate\Validation\ValidationException;

class CartService
{
    public function summarize(Cart $cart): array
    {
        $cart->loadMissing(['items.product']);

        $items = [];
        $subtotal = 0;

        foreach ($cart->items as $item) {
            $unitPrice = $item->product?->price ?? 0;
            $qty = $item->qty ?? 1;
            $lineTotal = $qty * $unitPrice;
            $subtotal += $lineTotal;

            $product = $item->product;
            $images = $product?->images ?? [];
            $firstImage = !empty($images) ? $images[0] : null;

            $items[] = [
                'id' => $item->id,
                'product_id' => $item->product_id,
                'size' => $item->size,
                'qty' => $qty,
                'unit_price' => $unitPrice,
                'line_total' => $lineTotal,
                'product' => [
                    'id' => $product?->id,
                    'name' => $product?->name,
                    'slug' => $product?->slug,
                    'category' => $product?->category,
                    'price' => $product?->price,
                    'old_price' => $product?->old_price,
                    'sale' => $product?->sale,
                    'sold_out' => $product?->sold_out,
                    'images' => $firstImage !== null ? [$firstImage] : [],
                ],
            ];
        }

        $threshold = SiteConfig::get('free_shipping_threshold_baht', 5250);
        $flat = SiteConfig::get('flat_shipping_cost_baht', 525);
        $shipping = $subtotal > 0 && $subtotal < $threshold ? (int) $flat : 0;
        $total = $subtotal + $shipping;
        $totalItems = $cart->items->sum('qty');

        return [
            'items' => $items,
            'subtotal' => $subtotal,
            'shipping' => $shipping,
            'total' => $total,
            'total_items' => $totalItems,
            'shipping_threshold' => $threshold,
        ];
    }

    public function addItem($cartOrContext, int $productId, string $size, int $qty = 1): CartItem
    {
        $cart = $this->resolveCart($cartOrContext);

        $product = Product::findOrFail($productId);

        $allowedSizes = ['R', 'M', 'L', 'XL'];
        if (!in_array($size, $allowedSizes, true)) {
            throw ValidationException::withMessages([
                'size' => ['Size must be one of: R, M, L, XL.'],
            ]);
        }

        if ($product->sold_out) {
            throw ValidationException::withMessages([
                'product_id' => ['Product is sold out.'],
            ]);
        }

        $item = $cart->items()
            ->where('product_id', $productId)
            ->where('size', $size)
            ->first()
            ?? new CartItem([
                'cart_id' => $cart->id,
                'product_id' => $productId,
                'size' => $size,
                'qty' => 0,
            ]);

        $item->qty += max(1, $qty);
        $cart->items()->save($item);

        $cart->refresh();
        return $item;
    }

    public function updateItemQty($cartOrContext, int $itemId, int $qty): ?CartItem
    {
        $cart = $this->resolveCart($cartOrContext);

        $item = $cart->items()->findOrFail($itemId);

        $qty = max(0, $qty);

        if ($qty === 0) {
            $item->delete();
            return null;
        }

        $item->update(['qty' => $qty]);

        return $item->fresh();
    }

    public function removeItem($cartOrContext, int $itemId): void
    {
        $cart = $this->resolveCart($cartOrContext);

        $item = $cart->items()->findOrFail($itemId);
        $item->delete();
    }

    public function clear($cartOrContext): void
    {
        $cart = $this->resolveCart($cartOrContext);

        $cart->items()->delete();
    }

    protected function resolveCart($cartOrContext): Cart
    {
        return $cartOrContext;
    }
}
