<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Message;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class AdminMessageController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'search' => ['nullable', 'string'],
            'read' => ['nullable', 'string', 'in:0,1'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $validated = $validator->validated();

        $query = Message::query();

        if (isset($validated['search'])) {
            $search = $validated['search'];
            $query->where(function ($q) use ($search) {
                $q->where('first_name', 'like', '%' . $search . '%')
                    ->orWhere('last_name', 'like', '%' . $search . '%')
                    ->orWhere('email', 'like', '%' . $search . '%')
                    ->orWhere('subject', 'like', '%' . $search . '%');
            });
        }

        if (isset($validated['read'])) {
            if ($validated['read'] === '1') {
                $query->whereNotNull('read_at');
            } else {
                $query->whereNull('read_at');
            }
        }

        $query->orderByDesc('created_at');

        $perPage = (int) ($validated['per_page'] ?? 20);
        $messages = $query->paginate($perPage);

        return response()->json([
            'data' => $messages->items(),
            'links' => [
                'first' => $messages->url(1),
                'last' => $messages->url($messages->lastPage()),
                'prev' => $messages->previousPageUrl(),
                'next' => $messages->nextPageUrl(),
            ],
            'meta' => [
                'current_page' => $messages->currentPage(),
                'from' => $messages->firstItem(),
                'last_page' => $messages->lastPage(),
                'per_page' => $messages->perPage(),
                'to' => $messages->lastItem(),
                'total' => $messages->total(),
            ],
        ]);
    }

    private function resolveMessage(string $key): ?Message
    {
        if (ctype_digit($key)) {
            $msg = Message::find((int) $key);
            if ($msg) {
                return $msg;
            }
        }

        return Message::where('reference', $key)->first();
    }

    public function show($id): JsonResponse
    {
        $message = $this->resolveMessage((string) $id);

        if (!$message) {
            return response()->json([
                'error' => 'Message not found',
                'message' => 'The requested message does not exist.',
            ], 404);
        }

        return response()->json([
            'data' => $message->toArray(),
        ]);
    }

    public function markRead($id): JsonResponse
    {
        $message = $this->resolveMessage((string) $id);

        if (!$message) {
            return response()->json([
                'error' => 'Message not found',
                'message' => 'The requested message does not exist.',
            ], 404);
        }

        if ($message->read_at === null) {
            $message->update([
                'read_at' => now(),
            ]);
        }

        return response()->json([
            'data' => $message->toArray(),
        ]);
    }
}
