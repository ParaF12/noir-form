<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class AdminOrderController extends Controller
{
    private function resolveOrder(string $key): ?Order
    {
        if (ctype_digit($key)) {
            $o = Order::with('items')->find((int) $key);
            if ($o) {
                return $o;
            }
        }

        return Order::with('items')->where('order_number', $key)->first();
    }

    public function index(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'status' => ['nullable', 'string', 'in:pending_payment,paid,shipped,delivered,cancelled'],
            'email' => ['nullable', 'string'],
            'date_from' => ['nullable', 'date_format:Y-m-d'],
            'date_to' => ['nullable', 'date_format:Y-m-d'],
            'sort' => ['nullable', 'string', 'in:newest,oldest'],
            'search' => ['nullable', 'string'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $validated = $validator->validated();

        $query = Order::with('items');

        if (isset($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        if (isset($validated['email'])) {
            $query->where('email', 'like', '%' . $validated['email'] . '%');
        }

        if (isset($validated['date_from'])) {
            $query->whereDate('created_at', '>=', $validated['date_from']);
        }

        if (isset($validated['date_to'])) {
            $query->whereDate('created_at', '<=', $validated['date_to']);
        }

        if (isset($validated['search'])) {
            $search = $validated['search'];
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', '%' . $search . '%')
                    ->orWhere('email', 'like', '%' . $search . '%');
            });
        }

        $sort = $validated['sort'] ?? 'newest';
        if ($sort === 'oldest') {
            $query->orderBy('created_at', 'asc');
        } else {
            $query->orderByDesc('created_at');
        }

        $perPage = (int) ($validated['per_page'] ?? 15);
        $orders = $query->paginate($perPage);

        $orders->getCollection()->transform(function ($order) {
            $orderArray = $order->toArray();
            $orderArray['payment_slip_url'] = $order->payment_slip_path
                ? Storage::url($order->payment_slip_path)
                : null;
            return $orderArray;
        });

        return response()->json([
            'data' => $orders->items(),
            'links' => [
                'first' => $orders->url(1),
                'last' => $orders->url($orders->lastPage()),
                'prev' => $orders->previousPageUrl(),
                'next' => $orders->nextPageUrl(),
            ],
            'meta' => [
                'current_page' => $orders->currentPage(),
                'from' => $orders->firstItem(),
                'last_page' => $orders->lastPage(),
                'per_page' => $orders->perPage(),
                'to' => $orders->lastItem(),
                'total' => $orders->total(),
            ],
        ]);
    }

    public function show($id): JsonResponse
    {
        $order = $this->resolveOrder((string) $id);

        if (!$order) {
            return response()->json([
                'error' => 'Order not found',
                'message' => 'The requested order does not exist.',
            ], 404);
        }

        $orderArray = $order->toArray();
        $orderArray['payment_slip_url'] = $order->payment_slip_path
            ? Storage::url($order->payment_slip_path)
            : null;

        return response()->json([
            'data' => $orderArray,
        ]);
    }

    public function updateStatus(Request $request, $id): JsonResponse
    {
        $order = $this->resolveOrder((string) $id);

        if (!$order) {
            return response()->json([
                'error' => 'Order not found',
                'message' => 'The requested order does not exist.',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'status' => ['required', 'string', 'in:pending_payment,paid,shipped,delivered,cancelled'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $validated = $validator->validated();
        $newStatus = $validated['status'];
        $currentStatus = $order->status;

        $transitions = [
            'pending_payment' => ['paid', 'cancelled'],
            'paid' => ['shipped', 'cancelled'],
            'shipped' => ['delivered'],
            'delivered' => [],
            'cancelled' => [],
        ];

        $allowedNext = $transitions[$currentStatus] ?? [];

        if (!in_array($newStatus, $allowedNext, true)) {
            $allowedStr = $allowedNext ? implode(', ', $allowedNext) : '(none)';
            return response()->json([
                'error' => 'invalid_transition',
                'message' => "Cannot transition order status from '{$currentStatus}' to '{$newStatus}'. Allowed next states: {$allowedStr}.",
            ], 422);
        }

        $updates = ['status' => $newStatus];
        $now = now();

        switch ($newStatus) {
            case 'paid':
                if ($order->paid_at === null) {
                    $updates['paid_at'] = $now;
                }
                break;
            case 'shipped':
                if ($order->shipped_at === null) {
                    $updates['shipped_at'] = $now;
                }
                break;
            case 'delivered':
                if ($order->delivered_at === null) {
                    $updates['delivered_at'] = $now;
                }
                break;
            case 'cancelled':
                if ($order->cancelled_at === null) {
                    $updates['cancelled_at'] = $now;
                }
                break;
        }

        $order->update($updates);
        $order->load('items');

        $orderArray = $order->toArray();
        $orderArray['payment_slip_url'] = $order->payment_slip_path
            ? Storage::url($order->payment_slip_path)
            : null;

        return response()->json([
            'data' => $orderArray,
        ]);
    }
}
