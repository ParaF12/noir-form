<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ArticleResource;
use App\Models\Article;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class AdminArticleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            's' => ['nullable', 'string'],
            'category' => ['nullable', 'string'],
            'featured' => ['nullable'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $validated = $validator->validated();

        $query = Article::query();

        if (isset($validated['s'])) {
            $search = $validated['s'];
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', '%' . $search . '%')
                    ->orWhere('slug', 'like', '%' . $search . '%')
                    ->orWhere('author->name', 'like', '%' . $search . '%');
            });
        }

        if (isset($validated['category'])) {
            $query->where('category', $validated['category']);
        }

        if (isset($validated['featured']) && ($validated['featured'] === '1' || $validated['featured'] === 1 || $validated['featured'] === true)) {
            $query->where('featured', 1);
        } elseif (isset($validated['featured']) && ($validated['featured'] === '0' || $validated['featured'] === 0 || $validated['featured'] === false)) {
            $query->where('featured', 0);
        }

        $query->orderByDesc('published_at')->orderByDesc('id');

        $perPage = (int) ($validated['per_page'] ?? 15);
        $articles = $query->paginate($perPage);

        return response()->json([
            'data' => ArticleResource::collection($articles->items()),
            'links' => [
                'first' => $articles->url(1),
                'last' => $articles->url($articles->lastPage()),
                'prev' => $articles->previousPageUrl(),
                'next' => $articles->nextPageUrl(),
            ],
            'meta' => [
                'current_page' => $articles->currentPage(),
                'from' => $articles->firstItem(),
                'last_page' => $articles->lastPage(),
                'per_page' => $articles->perPage(),
                'to' => $articles->lastItem(),
                'total' => $articles->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $coverIsFile = $request->hasFile('cover_image');
        $heroIsFile  = $request->hasFile('hero_image');
        $validator = Validator::make($request->all(), [
            'title' => ['required', 'string', 'min:2', 'max:255'],
            'slug' => ['required', 'string', 'min:2', 'max:191', 'unique:articles,slug', 'regex:/^[a-z0-9-]+$/'],
            'category' => ['required', 'in:Editorial,Trends,Showcase,Street Style,Profile,Craft'],
            'featured' => ['boolean'],
            'published_at' => ['nullable', 'date'],
            'excerpt' => ['nullable', 'string', 'min:1', 'max:2000'],
            'author' => ['nullable', 'array'],
            'author.name' => ['nullable', 'string', 'max:191'],
            'author.title' => ['nullable', 'string', 'max:191'],
            'author.avatar' => ['nullable', 'string', 'max:500'],
            'author.bio' => ['nullable', 'string'],
            'author.linkText' => ['nullable', 'string'],
            'content' => ['required', 'array', 'min:1'],
            'content.*.type' => ['required', 'string', 'in:heading,paragraph,figure'],
            'content.*.text' => ['nullable', 'string'],
            'content.*.image' => ['nullable', 'string', 'max:500'],
            'content.*.caption' => ['nullable', 'string', 'max:500'],
            'cover_image' => [
                'nullable',
                Rule::when($coverIsFile,
                    ['file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
                    ['string', 'max:500']
                ),
            ],
            'hero_image' => [
                'nullable',
                Rule::when($heroIsFile,
                    ['file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
                    ['string', 'max:500']
                ),
            ],
            'cover_file' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'hero_file'  => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $validated = $validator->validated();

        $coverImage = $validated['cover_image'] ?? null;
        if (is_object($coverImage) && $coverImage instanceof \Illuminate\Http\UploadedFile) {
            $coverImage = null;
        }
        $heroImage = $validated['hero_image'] ?? null;
        if (is_object($heroImage) && $heroImage instanceof \Illuminate\Http\UploadedFile) {
            $heroImage = null;
        }
        $timestamp = time();

        if ($request->hasFile('cover_file') || $request->hasFile('cover_image')) {
            $file = $request->hasFile('cover_file') ? $request->file('cover_file') : $request->file('cover_image');
            $extension = $file->getClientOriginalExtension();
            $filename = 'article-cover-' . $timestamp . '.' . $extension;
            $file->storeAs('articles', $filename, 'public');
            $coverImage = '/storage/articles/' . $filename;
        }

        if ($request->hasFile('hero_file') || $request->hasFile('hero_image')) {
            $file = $request->hasFile('hero_file') ? $request->file('hero_file') : $request->file('hero_image');
            $extension = $file->getClientOriginalExtension();
            $filename = 'article-hero-' . $timestamp . '.' . $extension;
            $file->storeAs('articles', $filename, 'public');
            $heroImage = '/storage/articles/' . $filename;
        }

        $author = $validated['author'] ?? [];
        if (! is_array($author)) $author = [];
        if (empty($author['name'])) $author['name'] = 'OnDeck Editorial';
        if (empty($author['title'])) $author['title'] = 'Staff';

        $article = Article::create([
            'title' => $validated['title'],
            'slug' => $validated['slug'],
            'category' => $validated['category'],
            'featured' => $validated['featured'] ?? false,
            'published_at' => $validated['published_at'] ?? null,
            'excerpt' => $validated['excerpt'] ?? null,
            'author' => $author,
            'content' => $validated['content'],
            'cover_image' => $coverImage,
            'hero_image' => $heroImage,
        ]);

        return response()->json([
            'data' => new ArticleResource($article),
        ], 201);
    }

    public function show($id): JsonResponse
    {
        $article = Article::find($id);

        if (!$article) {
            return response()->json([
                'error' => 'Article not found',
                'message' => 'The requested article does not exist.',
            ], 404);
        }

        return response()->json([
            'data' => new ArticleResource($article),
        ]);
    }

    public function update(Request $request, $id): JsonResponse
    {
        $article = Article::find($id);

        if (!$article) {
            return response()->json([
                'error' => 'Article not found',
                'message' => 'The requested article does not exist.',
            ], 404);
        }

        $coverIsFile = $request->hasFile('cover_image');
        $heroIsFile  = $request->hasFile('hero_image');
        $validator = Validator::make($request->all(), [
            'title' => ['required', 'string', 'min:2', 'max:255'],
            'slug' => ['required', 'string', 'min:2', 'max:191', 'unique:articles,slug,' . $article->id, 'regex:/^[a-z0-9-]+$/'],
            'category' => ['required', 'in:Editorial,Trends,Showcase,Street Style,Profile,Craft'],
            'featured' => ['boolean'],
            'published_at' => ['nullable', 'date'],
            'excerpt' => ['nullable', 'string', 'min:1', 'max:2000'],
            'author' => ['nullable', 'array'],
            'author.name' => ['nullable', 'string', 'max:191'],
            'author.title' => ['nullable', 'string', 'max:191'],
            'author.avatar' => ['nullable', 'string', 'max:500'],
            'author.bio' => ['nullable', 'string'],
            'author.linkText' => ['nullable', 'string'],
            'content' => ['required', 'array', 'min:1'],
            'content.*.type' => ['required', 'string', 'in:heading,paragraph,figure'],
            'content.*.text' => ['nullable', 'string'],
            'content.*.image' => ['nullable', 'string', 'max:500'],
            'content.*.caption' => ['nullable', 'string', 'max:500'],
            'cover_image' => [
                'nullable',
                Rule::when($coverIsFile,
                    ['file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
                    ['string', 'max:500']
                ),
            ],
            'hero_image' => [
                'nullable',
                Rule::when($heroIsFile,
                    ['file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
                    ['string', 'max:500']
                ),
            ],
            'cover_file' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'hero_file'  => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $validated = $validator->validated();

        $coverImage = $validated['cover_image'] ?? $article->cover_image;
        if (is_object($coverImage) && $coverImage instanceof \Illuminate\Http\UploadedFile) {
            $coverImage = $article->cover_image;
        }
        $heroImage = $validated['hero_image'] ?? $article->hero_image;
        if (is_object($heroImage) && $heroImage instanceof \Illuminate\Http\UploadedFile) {
            $heroImage = $article->hero_image;
        }
        $timestamp = time();

        if ($request->hasFile('cover_file') || $request->hasFile('cover_image')) {
            $file = $request->hasFile('cover_file') ? $request->file('cover_file') : $request->file('cover_image');
            $extension = $file->getClientOriginalExtension();
            $filename = 'article-cover-' . $timestamp . '.' . $extension;
            $file->storeAs('articles', $filename, 'public');
            $coverImage = '/storage/articles/' . $filename;
        }

        if ($request->hasFile('hero_file') || $request->hasFile('hero_image')) {
            $file = $request->hasFile('hero_file') ? $request->file('hero_file') : $request->file('hero_image');
            $extension = $file->getClientOriginalExtension();
            $filename = 'article-hero-' . $timestamp . '.' . $extension;
            $file->storeAs('articles', $filename, 'public');
            $heroImage = '/storage/articles/' . $filename;
        }

        $author = $validated['author'] ?? [];
        if (! is_array($author)) $author = [];
        if (empty($author['name'])) $author['name'] = 'OnDeck Editorial';
        if (empty($author['title'])) $author['title'] = 'Staff';

        $article->update([
            'title' => $validated['title'],
            'slug' => $validated['slug'],
            'category' => $validated['category'],
            'featured' => $validated['featured'] ?? $article->featured,
            'published_at' => $validated['published_at'] ?? null,
            'excerpt' => $validated['excerpt'] ?? null,
            'author' => $author,
            'content' => $validated['content'],
            'cover_image' => $coverImage,
            'hero_image' => $heroImage,
        ]);

        return response()->json([
            'data' => new ArticleResource($article),
        ]);
    }

    public function destroy($id): JsonResponse
    {
        $article = Article::find($id);

        if (!$article) {
            return response()->json([
                'error' => 'Article not found',
                'message' => 'The requested article does not exist.',
            ], 404);
        }

        $article->delete();

        return response()->json([
            'data' => [
                'deleted' => true,
            ],
        ]);
    }
}
