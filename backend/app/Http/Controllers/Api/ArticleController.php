<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ArticleCollection;
use App\Http\Resources\ArticleResource;
use App\Models\Article;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ArticleController extends Controller
{
    public function index(Request $request): ArticleCollection
    {
        $validator = Validator::make($request->all(), [
            'category' => ['nullable', 'string'],
            'featured' => ['nullable'],
            'sort' => ['nullable', 'string', 'in:newest,oldest,title_asc'],
            'per_page' => ['nullable', 'integer', 'between:3,120'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $validated = $validator->validated();

        $query = Article::query();

        if (isset($validated['category'])) {
            $query->where('category', $validated['category']);
        }

        if (isset($validated['featured'])) {
            $featured = $validated['featured'];
            if ($featured === '1' || $featured === 'true' || $featured === true) {
                $query->where('featured', 1);
            }
        }

        $sort = $validated['sort'] ?? 'newest';
        match ($sort) {
            'newest' => $query->orderByDesc('published_at')->orderByDesc('id'),
            'oldest' => $query->orderBy('published_at')->orderBy('id'),
            'title_asc' => $query->orderBy('title'),
            default => $query->orderByDesc('published_at')->orderByDesc('id'),
        };

        $perPage = (int) ($validated['per_page'] ?? 9);

        return new ArticleCollection($query->paginate($perPage));
    }

    public function show($slugOrId): JsonResponse|ArticleResource
    {
        $article = Article::where('slug', $slugOrId)->first();

        if (!$article && ctype_digit((string) $slugOrId)) {
            $article = Article::find((int) $slugOrId);
        }

        if (!$article) {
            return response()->json([
                'error' => 'Article not found',
                'message' => 'The requested article does not exist.',
            ], 404);
        }

        return new ArticleResource($article);
    }
}
