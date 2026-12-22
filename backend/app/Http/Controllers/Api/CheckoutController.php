<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Checkout\SubmitCheckoutRequest;
use App\Models\Cart;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\SiteConfig;
use App\Services\CartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class CheckoutController extends Controller
{
    public function submit(SubmitCheckoutRequest $request): JsonResponse
    {
        $user = $request->user();
        $guestToken = $request->header('X-Guest-Token');

        $cart = Cart::findOrCreateForGuest($user, $guestToken, false);

        if (!$cart || $cart->items()->count() === 0) {
            return response()->json([
                'error' => 'cart_empty',
                'message' => 'Your cart is empty.',
            ], 422, ['Content-Type' => 'application/json']);
        }

        $cartService = app(CartService::class);
        $summary = $cartService->summarize($cart);

        if ($summary['total_items'] === 0) {
            return response()->json([
                'error' => 'cart_empty',
                'message' => 'Your cart is empty.',
            ], 422, ['Content-Type' => 'application/json']);
        }

        $soldOutProducts = [];
        foreach ($summary['items'] as $item) {
            $productId = $item['product_id'];
            $product = \App\Models\Product::find($productId);
            if ($product && $product->sold_out) {
                $soldOutProducts[] = $productId;
            }
        }

        if (!empty($soldOutProducts)) {
            return response()->json([
                'error' => 'product_sold_out',
                'message' => 'Some items are no longer available',
                'affected' => $soldOutProducts,
            ], 409, ['Content-Type' => 'application/json']);
        }

        $orderNumber = $this->generateUniqueOrderNumber();
        $file = $request->file('payment_slip');
        $extension = $file->guessExtension();
        $fileName = $orderNumber . '.' . $extension;
        $relativeDir = 'payment-slips';
        $storagePath = storage_path('app/public/' . $relativeDir);

        if (!is_dir($storagePath)) {
            mkdir($storagePath, 0755, true);
        }

        $file->storeAs($relativeDir, $fileName, 'public');
        $paymentSlipRelativePath = '/storage/' . $relativeDir . '/' . $fileName;
        $paymentSlipFullPath = $storagePath . '/' . $fileName;

        $billingSame = $request->boolean('billing_same');

        $shipFirstName = $request->input('first_name');
        $shipLastName = $request->input('last_name');
        $shipCompany = $request->input('company');
        $shipAddress = $request->input('address');
        $shipCity = $request->input('city');
        $shipState = $request->input('state');
        $shipCountry = $request->input('country');
        $shipPostcode = $request->input('postcode');

        if ($billingSame) {
            $billFirstName = $shipFirstName;
            $billLastName = $shipLastName;
            $billCompany = $shipCompany;
            $billAddress = $shipAddress;
            $billCity = $shipCity;
            $billState = $shipState;
            $billCountry = $shipCountry;
            $billPostcode = $shipPostcode;
            $billPhone = $request->input('phone');
        } else {
            $billFirstName = $request->input('billing_first_name');
            $billLastName = $request->input('billing_last_name');
            $billCompany = $request->input('company');
            $billAddress = $request->input('billing_address');
            $billCity = $request->input('billing_city');
            $billState = $request->input('billing_state');
            $billCountry = $request->input('billing_country');
            $billPostcode = $request->input('billing_postcode');
            $billPhone = $request->input('billing_phone');
        }

        $bankTransferDetails = SiteConfig::get('bank_transfer_details');

        DB::beginTransaction();

        try {
            $order = new Order();
            $order->forceFill([
                'order_number' => $orderNumber,
                'user_id' => $user?->id,
                'guest_token' => $user ? null : $guestToken,
                'email' => $request->input('email'),
                'phone' => $request->input('phone'),
                'status' => 'pending_payment',
                'ship_first_name' => $shipFirstName,
                'ship_last_name' => $shipLastName,
                'ship_company' => $shipCompany,
                'ship_address' => $shipAddress,
                'ship_city' => $shipCity,
                'ship_state' => $shipState,
                'ship_country' => $shipCountry,
                'ship_postcode' => $shipPostcode,
                'bill_first_name' => $billFirstName,
                'bill_last_name' => $billLastName,
                'bill_company' => $billCompany,
                'bill_address' => $billAddress,
                'bill_city' => $billCity,
                'bill_state' => $billState,
                'bill_country' => $billCountry,
                'bill_postcode' => $billPostcode,
                'bill_phone' => $billPhone,
                'subtotal' => (int) $summary['subtotal'],
                'shipping' => (int) $summary['shipping'],
                'total' => (int) $summary['total'],
                'payment_method' => $request->input('payment_method'),
                'payment_slip_path' => $paymentSlipRelativePath,
                'order_notes' => $request->input('order_notes'),
                'bank_transfer_details' => $bankTransferDetails,
            ]);
            $order->save();

            $orderItemsSnapshot = [];
            foreach ($summary['items'] as $item) {
                $orderItem = OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $item['product_id'],
                    'product_name' => $item['product']['name'],
                    'product_slug' => $item['product']['slug'],
                    'size' => $item['size'],
                    'qty' => (int) $item['qty'],
                    'unit_price' => (int) $item['unit_price'],
                ]);

                $orderItemsSnapshot[] = [
                    'id' => $orderItem->id,
                    'order_id' => $orderItem->order_id,
                    'product_id' => $orderItem->product_id,
                    'product_name' => $orderItem->product_name,
                    'product_slug' => $orderItem->product_slug,
                    'size' => $orderItem->size,
                    'qty' => $orderItem->qty,
                    'unit_price' => $orderItem->unit_price,
                ];
            }

            $cartService->clear($cart);

            DB::commit();

            return response()->json([
                'data' => [
                    'order_number' => $order->order_number,
                    'status' => $order->status,
                    'total' => $order->total,
                    'subtotal' => $order->subtotal,
                    'shipping' => $summary['shipping'],
                    'email' => $order->email,
                    'submitted_at' => $order->created_at,
                    'payment_slip_url' => asset($paymentSlipRelativePath),
                    'items' => $orderItemsSnapshot,
                ],
            ], 201, ['Content-Type' => 'application/json']);
        } catch (\Throwable $e) {
            DB::rollBack();

            if (file_exists($paymentSlipFullPath)) {
                unlink($paymentSlipFullPath);
            }

            return response()->json([
                'error' => 'checkout_failed',
                'message' => 'Unable to process checkout right now.',
            ], 500, ['Content-Type' => 'application/json']);
        }
    }

    private function generateUniqueOrderNumber(): string
    {
        $tries = 0;
        do {
            $orderNumber = 'ONDECK-' . str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            $exists = Order::where('order_number', $orderNumber)->exists();
            $tries++;
        } while ($exists && $tries < 10);

        return $orderNumber;
    }
}
