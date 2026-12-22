<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $user = User::create([
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => 'customer',
        ]);

        return response()->json([
            'data' => [
                'user' => $user,
                'token' => $user->createToken('auth_token')->plainTextToken,
            ],
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $creds = $request->only('email', 'password');

        $user = User::where('email', $creds['email'])->first();
        if (!$user || !Hash::check($creds['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => __('auth.failed'),
            ]);
        }

        return response()->json([
            'data' => [
                'user' => $user,
                'token' => $user->createToken('auth_token')->plainTextToken,
            ],
        ], 200);
    }

    public function logout(Request $request): JsonResponse
    {
        if ($user = $request->user()) {
            $user->currentAccessToken()?->delete();
        }

        return response()->json(['message' => 'Logged out'], 200);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'data' => [
                'user' => $request->user(),
            ],
        ], 200);
    }

    public function forgotPassword(ForgotPasswordRequest $request): JsonResponse
    {
        $status = Password::sendResetLink($request->only('email'));

        return $status === Password::RESET_LINK_SENT
            ? response()->json(['message' => __($status)], 200)
            : response()->json(['message' => __($status)], 422);
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function ($user, $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                ])->setRememberToken(Str::random(60));
                $user->save();
            }
        );

        return $status === Password::PASSWORD_RESET
            ? response()->json(['message' => __($status)], 200)
            : response()->json(['message' => __($status)], 422);
    }

    public function addresses(Request $request): JsonResponse
    {
        $user = $request->user()->loadMissing('addresses');

        return response()->json([
            'data' => [
                'addresses' => $user->addresses,
                'default_id' => $user->addresses->firstWhere('is_default', true)?->id,
            ],
        ]);
    }

    public function updateAddresses(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'shipping_first_name' => 'sometimes|string|max:50',
            'shipping_last_name'  => 'sometimes|string|max:50',
            'shipping_phone'      => 'sometimes|nullable|string|max:30',
            'shipping_line_1'     => 'sometimes|string|max:255',
            'shipping_line_2'     => 'sometimes|nullable|string|max:255',
            'shipping_city'       => 'sometimes|string|max:100',
            'shipping_state'      => 'sometimes|nullable|string|max:100',
            'shipping_postcode'   => 'sometimes|nullable|string|max:20',
            'shipping_country'    => 'sometimes|string|size:2',
            'billing_same_as_shipping' => 'sometimes|boolean',
            'billing_first_name'  => 'sometimes|nullable|string|max:50',
            'billing_last_name'   => 'sometimes|nullable|string|max:50',
            'billing_phone'       => 'sometimes|nullable|string|max:30',
            'billing_line_1'      => 'sometimes|nullable|string|max:255',
            'billing_line_2'      => 'sometimes|nullable|string|max:255',
            'billing_city'        => 'sometimes|nullable|string|max:100',
            'billing_state'       => 'sometimes|nullable|string|max:100',
            'billing_postcode'    => 'sometimes|nullable|string|max:20',
            'billing_country'     => 'sometimes|nullable|string|size:2',
        ]);

        $user = $request->user();

        $shipData = [
            'label' => 'shipping',
            'is_default' => true,
            'first_name' => $validated['shipping_first_name']  ?? $user->first_name,
            'last_name'  => $validated['shipping_last_name']   ?? $user->last_name,
            'phone'      => $validated['shipping_phone']       ?? null,
            'line_1'     => $validated['shipping_line_1']      ?? '',
            'line_2'     => $validated['shipping_line_2']      ?? null,
            'city'       => $validated['shipping_city']        ?? '',
            'state'      => $validated['shipping_state']       ?? null,
            'postcode'   => $validated['shipping_postcode']    ?? null,
            'country'    => $validated['shipping_country']     ?? 'TH',
        ];

        $same = $validated['billing_same_as_shipping'] ?? true;
        $billData = $same
            ? array_replace($shipData, ['label' => 'billing', 'is_default' => false])
            : [
                'label' => 'billing',
                'is_default' => false,
                'first_name' => $validated['billing_first_name'] ?? $user->first_name,
                'last_name'  => $validated['billing_last_name']  ?? $user->last_name,
                'phone'      => $validated['billing_phone']      ?? null,
                'line_1'     => $validated['billing_line_1']     ?? '',
                'line_2'     => $validated['billing_line_2']     ?? null,
                'city'       => $validated['billing_city']       ?? '',
                'state'      => $validated['billing_state']      ?? null,
                'postcode'   => $validated['billing_postcode']   ?? null,
                'country'    => $validated['billing_country']    ?? 'TH',
            ];

        $user->addresses()->whereIn('label', ['shipping','billing'])->delete();
        $user->addresses()->createMany([$shipData, $billData]);
        $user->loadMissing('addresses');

        return response()->json([
            'data' => [
                'addresses' => $user->addresses,
                'default_id' => $user->addresses->firstWhere('is_default', true)?->id,
            ],
        ]);
    }

    public function orders(Request $request): JsonResponse
    {
        $user = $request->user();
        $orders = \App\Models\Order::query()
            ->where('user_id', $user->id)
            ->with('items')
            ->orderByDesc('created_at')
            ->paginate(10);

        return response()->json([
            'data' => $orders->items(),
            'links' => [
                'first' => $orders->url(1),
                'last'  => $orders->url($orders->lastPage()),
                'prev'  => $orders->previousPageUrl(),
                'next'  => $orders->nextPageUrl(),
            ],
            'meta' => [
                'current_page' => $orders->currentPage(),
                'from'         => $orders->firstItem(),
                'to'           => $orders->lastItem(),
                'total'        => $orders->total(),
                'per_page'     => $orders->perPage(),
                'last_page'    => $orders->lastPage(),
                'path'         => $orders->path(),
            ],
        ]);
    }
}
