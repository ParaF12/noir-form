<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\SiteConfig;
use App\Services\CartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class CartController extends Controller
{
    protected function resolveCart(Request $request, bool $create = true): ?Cart
    {
        if ($user = $request->user()) {
            return Cart::findOrCreateForGuest($user, null, $create);
        }

        return Cart::findOrCreateForGuest(null, $request->header('X-Guest-Token'), $create);
    }

    public function index(Request $request): JsonResponse
    {
        $cart = $this->resolveCart($request, false);
        $cartService = app(CartService::class);

        if (!$cart) {
            $summary = [
                'items' => [],
                'subtotal' => 0,
                'shipping' => 0,
                'total' => 0,
                'total_items' => 0,
                'shipping_threshold' => SiteConfig::get('free_shipping_threshold_baht', 5250),
            ];
        } else {
            $summary = $cartService->summarize($cart);
        }

        $data = ['data' => $summary];

        $guestToken = $request->header('X-Guest-Token');
        if ($guestToken && !$request->user()) {
            $data['data']['guest_token'] = $guestToken;
        }

        return response()->json($data, 200, ['Content-Type' => 'application/json']);
    }

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'size' => ['required', 'string', 'in:R,M,L,XL'],
            'qty' => ['sometimes', 'integer', 'min:1', 'max:99'],
        ]);

        $validated = $validator->validated();
        $qty = $validated['qty'] ?? 1;

        $isGuest = !$request->user();
        $existingGuestToken = $request->header('X-Guest-Token');

        $cart = $this->resolveCart($request, true);

        $cartService = app(CartService::class);
        $item = $cartService->addItem($cart, (int) $validated['product_id'], (string) $validated['size'], (int) $qty);
        $summary = $cartService->summarize($cart);

        $newGuestToken = null;
        $responseGuestToken = null;

        if ($isGuest) {
            $responseGuestToken = $cart->guest_token;
            if (!$existingGuestToken && $responseGuestToken) {
                $newGuestToken = $responseGuestToken;
            }
        }

        if ($responseGuestToken) {
            $summary['guest_token'] = $responseGuestToken;
        }

        $data = [
            'data' => [
                'item' => $item,
                'summary' => $summary,
            ],
        ];

        $headers = ['Content-Type' => 'application/json'];
        if ($newGuestToken) {
            $headers['X-Guest-Token'] = $newGuestToken;
        }

        return response()->json($data, 201, $headers);
    }

    public function update(Request $request, int $itemId): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'qty' => ['required', 'integer', 'min:0', 'max:99'],
        ]);

        $validated = $validator->validated();
        $qty = (int) $validated['qty'];

        $cart = $this->resolveCart($request, false);

        if (!$cart) {
            return response()->json([
                'error' => 'Cart not found',
                'message' => 'No cart exists for this session.',
            ], 404, ['Content-Type' => 'application/json']);
        }

        $cartService = app(CartService::class);
        $item = $cartService->updateItemQty($cart, $itemId, $qty);
        $summary = $cartService->summarize($cart);

        $guestToken = $request->header('X-Guest-Token');
        if ($guestToken && !$request->user()) {
            $summary['guest_token'] = $guestToken;
        }

        $data = [
            'data' => [
                'item' => $item,
                'summary' => $summary,
            ],
        ];

        return response()->json($data, 200, ['Content-Type' => 'application/json']);
    }

    public function destroyItem(Request $request, int $itemId): JsonResponse
    {
        $cart = $this->resolveCart($request, false);

        if (!$cart) {
            return response()->json([
                'error' => 'Cart not found',
                'message' => 'No cart exists for this session.',
            ], 404, ['Content-Type' => 'application/json']);
        }

        $cartService = app(CartService::class);
        $cartService->removeItem($cart, $itemId);
        $summary = $cartService->summarize($cart);

        $guestToken = $request->header('X-Guest-Token');
        if ($guestToken && !$request->user()) {
            $summary['guest_token'] = $guestToken;
        }

        $data = [
            'data' => [
                'summary' => $summary,
                'status' => 'removed',
            ],
        ];

        return response()->json($data, 200, ['Content-Type' => 'application/json']);
    }

    public function clearAll(Request $request): JsonResponse
    {
        $cart = $this->resolveCart($request, false);

        if (!$cart) {
            $summary = [
                'items' => [],
                'subtotal' => 0,
                'shipping' => 0,
                'total' => 0,
                'total_items' => 0,
                'shipping_threshold' => SiteConfig::get('free_shipping_threshold_baht', 5250),
            ];
        } else {
            $cartService = app(CartService::class);
            $cartService->clear($cart);
            $summary = $cartService->summarize($cart);
        }

        $guestToken = $request->header('X-Guest-Token');
        if ($guestToken && !$request->user()) {
            $summary['guest_token'] = $guestToken;
        }

        $data = [
            'data' => [
                'summary' => $summary,
                'status' => 'cleared',
            ],
        ];

        return response()->json($data, 200, ['Content-Type' => 'application/json']);
    }
}
