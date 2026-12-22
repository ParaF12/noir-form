<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SeasonResource;
use App\Models\Season;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SeasonController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Season::query()->where('is_published', true);
        $query->orderBy('sort_order', 'asc')->orderByDesc('id');
        $perPage = (int) $request->input('per_page', 96);
        if ($perPage < 1) $perPage = 96;
        if ($perPage > 200) $perPage = 200;
        $seasons = $query->paginate($perPage);

        return response()->json([
            'data' => SeasonResource::collection($seasons->items()),
            'links' => [
                'first' => $seasons->url(1),
                'last' => $seasons->url($seasons->lastPage()),
                'prev' => $seasons->previousPageUrl(),
                'next' => $seasons->nextPageUrl(),
            ],
            'meta' => [
                'current_page' => $seasons->currentPage(),
                'from' => $seasons->firstItem(),
                'last_page' => $seasons->lastPage(),
                'per_page' => $seasons->perPage(),
                'to' => $seasons->lastItem(),
                'total' => $seasons->total(),
            ],
        ]);
    }

    public function show(string $slugOrId): JsonResponse
    {
        $query = Season::query()->where('is_published', true);
        $season = null;
        if (ctype_digit((string) $slugOrId)) {
            $season = (clone $query)->where('id', (int) $slugOrId)->first();
        }
        if (!$season) {
            $season = $query->where('slug', (string) $slugOrId)->first();
        }
        if (!$season) {
            return response()->json([
                'error' => 'season_not_found',
                'message' => 'The requested season does not exist.',
            ], 404, ['Content-Type' => 'application/json']);
        }
        return response()->json(['data' => new SeasonResource($season)]);
    }
}
