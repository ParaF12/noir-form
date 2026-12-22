<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\SeasonResource;
use App\Models\Season;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class AdminSeasonController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            's' => ['nullable', 'string'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:200'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $validated = $validator->validated();

        $query = Season::query();

        if (isset($validated['s'])) {
            $search = $validated['s'];
            $query->where(function ($q) use ($search) {
                $q->where('label', 'like', '%' . $search . '%')
                    ->orWhere('slug', 'like', '%' . $search . '%');
            });
        }

        $query->orderBy('sort_order', 'asc')->orderByDesc('id');

        $perPage = (int) ($validated['per_page'] ?? 50);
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

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'label' => ['required', 'string', 'min:2', 'max:100'],
            'slug' => ['required', 'string', 'min:2', 'max:191', 'unique:seasons,slug', 'regex:/^[a-z0-9-]+$/'],
            'description' => ['nullable', 'string', 'max:65000'],
            'pieces' => ['nullable', 'array'],
            'pieces.*.title' => ['nullable', 'string', 'max:255'],
            'pieces.*.img' => ['nullable', 'string', 'max:500'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'is_published' => ['boolean'],
            'piece_files' => ['nullable', 'array'],
            'piece_files.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $validated = $validator->validated();
        $pieces = $validated['pieces'] ?? [];
        $pieces = is_array($pieces) ? array_values($pieces) : [];

        if ($request->hasFile('piece_files')) {
            $timestamp = time();
            foreach ($request->file('piece_files') as $index => $file) {
                $extension = $file->getClientOriginalExtension();
                $filename = 'season-' . $timestamp . '-' . $index . '.' . $extension;
                $file->storeAs('seasons', $filename, 'public');
                $img = '/storage/seasons/' . $filename;
                if (isset($pieces[$index]) && is_array($pieces[$index])) {
                    $pieces[$index]['img'] = $pieces[$index]['img'] ?: $img;
                } else {
                    $pieces[$index] = ['title' => '', 'img' => $img];
                }
            }
        }

        // normalize pieces to array-only
        $pieces = array_map(function ($p) {
            if (is_array($p)) {
                return ['title' => isset($p['title']) ? (string) $p['title'] : '', 'img' => isset($p['img']) ? (string) $p['img'] : ''];
            }
            return ['title' => '', 'img' => is_string($p) ? $p : ''];
        }, $pieces);

        $season = Season::create([
            'label' => $validated['label'],
            'slug' => $validated['slug'],
            'description' => $validated['description'] ?? null,
            'pieces' => $pieces,
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_published' => $validated['is_published'] ?? true,
        ]);

        return response()->json(['data' => new SeasonResource($season)], 201);
    }

    public function show($id): JsonResponse
    {
        $season = Season::find($id);
        if (!$season) {
            return response()->json([
                'error' => 'Season not found',
                'message' => 'The requested season does not exist.',
            ], 404);
        }
        return response()->json(['data' => new SeasonResource($season)]);
    }

    public function update(Request $request, $id): JsonResponse
    {
        $season = Season::find($id);
        if (!$season) {
            return response()->json([
                'error' => 'Season not found',
                'message' => 'The requested season does not exist.',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'label' => ['required', 'string', 'min:2', 'max:100'],
            'slug' => ['required', 'string', 'min:2', 'max:191', 'unique:seasons,slug,' . $season->id, 'regex:/^[a-z0-9-]+$/'],
            'description' => ['nullable', 'string', 'max:65000'],
            'pieces' => ['nullable', 'array'],
            'pieces.*.title' => ['nullable', 'string', 'max:255'],
            'pieces.*.img' => ['nullable', 'string', 'max:500'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'is_published' => ['boolean'],
            'piece_files' => ['nullable', 'array'],
            'piece_files.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $validated = $validator->validated();
        $pieces = $validated['pieces'] ?? ($season->pieces ? $season->pieces->toArray() : []);
        $pieces = is_array($pieces) ? array_values($pieces) : [];

        if ($request->hasFile('piece_files')) {
            $timestamp = time();
            foreach ($request->file('piece_files') as $index => $file) {
                $extension = $file->getClientOriginalExtension();
                $filename = 'season-' . $timestamp . '-' . $index . '.' . $extension;
                $file->storeAs('seasons', $filename, 'public');
                $img = '/storage/seasons/' . $filename;
                if (isset($pieces[$index]) && is_array($pieces[$index])) {
                    $pieces[$index]['img'] = $img;
                } else {
                    $pieces[$index] = ['title' => '', 'img' => $img];
                }
            }
        }

        $pieces = array_map(function ($p) {
            if (is_array($p)) {
                return ['title' => isset($p['title']) ? (string) $p['title'] : '', 'img' => isset($p['img']) ? (string) $p['img'] : ''];
            }
            return ['title' => '', 'img' => is_string($p) ? $p : ''];
        }, $pieces);

        $season->update([
            'label' => $validated['label'],
            'slug' => $validated['slug'],
            'description' => $validated['description'] ?? $season->description,
            'pieces' => $pieces,
            'sort_order' => $validated['sort_order'] ?? $season->sort_order,
            'is_published' => isset($validated['is_published']) ? (bool) $validated['is_published'] : $season->is_published,
        ]);

        return response()->json(['data' => new SeasonResource($season)]);
    }

    public function destroy($id): JsonResponse
    {
        $season = Season::find($id);
        if (!$season) {
            return response()->json([
                'error' => 'Season not found',
                'message' => 'The requested season does not exist.',
            ], 404);
        }

        $pieces = $season->pieces ? $season->pieces->toArray() : [];
        foreach ($pieces as $p) {
            $img = $p['img'] ?? null;
            if (is_string($img) && str_starts_with($img, '/storage/seasons/')) {
                $rel = ltrim($img, '/storage/');
                if (Storage::disk('public')->exists($rel)) {
                    Storage::disk('public')->delete($rel);
                }
            }
        }

        $season->delete();
        return response()->json(['data' => ['deleted' => true, 'id' => (int) $id]]);
    }
}
