<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Message;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ContactController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name'       => ['nullable', 'string', 'min:2', 'max:150'],
            'first_name' => ['nullable', 'string', 'min:2', 'max:50'],
            'last_name'  => ['nullable', 'string', 'min:2', 'max:50'],
            'email'      => ['required', 'email', 'min:2', 'max:255'],
            'phone'      => ['nullable', 'string', 'min:4', 'max:30'],
            'subject'    => ['nullable', 'string', 'min:2', 'max:200'],
            'message'    => ['required', 'string', 'min:2', 'max:5000'],
        ]);

        $validator->after(function ($v) use ($request) {
            $hasSplit = $request->filled('first_name') && $request->filled('last_name');
            $hasSingle = $request->filled('name');
            if (!$hasSplit && !$hasSingle) {
                $v->errors()->add('name', 'Please provide your full name.');
                $v->errors()->add('first_name', 'First name is required when last name is provided.');
            }
        });

        if ($validator->fails()) {
            return response()->json([
                'message' => 'The given data was invalid.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $validated = $validator->validated();

        if (!empty($validated['name'])) {
            $parts = preg_split('/\s+/', trim($validated['name']), 2);
            $firstName = $parts[0] ?? '';
            $lastName  = $parts[1] ?? '';
        } else {
            $firstName = $validated['first_name'] ?? '';
            $lastName  = $validated['last_name']  ?? '';
        }

        do {
            $reference = 'MSG-' . str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        } while (Message::where('reference', $reference)->exists());

        Message::create([
            'reference'  => $reference,
            'first_name' => $firstName,
            'last_name'  => $lastName,
            'email'      => $validated['email'],
            'phone'      => $validated['phone'] ?? null,
            'subject'    => $validated['subject'] ?? null,
            'message'    => $validated['message'],
            'read_at'    => null,
        ]);

        return response()->json([
            'data' => [
                'reference'    => $reference,
                'status'       => 'submitted',
                'submitted_at' => now()->toIso8601String(),
            ],
        ], 201);
    }
}
