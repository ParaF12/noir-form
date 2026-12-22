<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderStatusController extends Controller
{
    public function show(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::with('items')->where('order_number', $orderNumber)->first();

        if (!$order) {
            return response()->json([
                'error' => 'Order not found',
                'message' => 'The requested order could not be found.',
            ], 404, ['Content-Type' => 'application/json']);
        }

        $user = $request->user();
        $isAuthorized = false;

        if ($user && $user->id === $order->user_id) {
            $isAuthorized = true;
        }

        if (!$isAuthorized) {
            $orderEmailHeader = $request->header('X-Order-Email');
            if ($orderEmailHeader && strcasecmp($orderEmailHeader, (string) $order->email) === 0) {
                $isAuthorized = true;
            }
        }

        if (!$isAuthorized) {
            return response()->json([
                'error' => 'forbidden',
                'message' => 'Order access denied. Provide the matching email or authenticate.',
            ], 403, ['Content-Type' => 'application/json']);
        }

        $estimatedDeliveryText = $this->getEstimatedDeliveryText($order->status);

        $shippingSnapshot = [
            'ship_first_name' => $order->ship_first_name,
            'ship_last_name' => $order->ship_last_name,
            'ship_company' => $order->ship_company,
            'ship_address' => $order->ship_address,
            'ship_city' => $order->ship_city,
            'ship_state' => $order->ship_state,
            'ship_country' => $order->ship_country,
            'ship_postcode' => $order->ship_postcode,
        ];

        $items = $order->items->map(function ($item) {
            return [
                'id' => $item->id,
                'order_id' => $item->order_id,
                'product_id' => $item->product_id,
                'product_name' => $item->product_name,
                'product_slug' => $item->product_slug,
                'size' => $item->size,
                'qty' => $item->qty,
                'unit_price' => $item->unit_price,
            ];
        })->toArray();

        $data = [
            'data' => [
                'order_number' => $order->order_number,
                'status' => $order->status,
                'total' => $order->total,
                'subtotal' => $order->subtotal,
                'shipping' => $order->shipping,
                'email' => $order->email,
                'created_at' => $order->created_at,
                'paid_at' => $order->paid_at,
                'shipped_at' => $order->shipped_at,
                'delivered_at' => $order->delivered_at,
                'cancelled_at' => $order->cancelled_at,
                'estimated_delivery_text' => $estimatedDeliveryText,
                'bank_transfer_details' => $order->bank_transfer_details,
                'items' => $items,
                'shipping_snapshot' => $shippingSnapshot,
                'payment_slip_url' => $order->payment_slip_path ? asset($order->payment_slip_path) : null,
            ],
        ];

        if ($user && $user->id === $order->user_id) {
            $data['data']['phone'] = $order->phone;
        }

        return response()->json($data, 200, ['Content-Type' => 'application/json']);
    }

    private function getEstimatedDeliveryText(string $status): string
    {
        return match ($status) {
            'pending_payment' => 'Once payment is confirmed, your order will ship within 1–2 business days.',
            'paid' => 'Your order will be dispatched within 1–2 business days.',
            'shipped' => 'Your order is on the way. Delivery takes 2–5 business days.',
            'delivered' => 'Delivered.',
            'cancelled' => 'Cancelled.',
            default => '',
        };
    }
}
