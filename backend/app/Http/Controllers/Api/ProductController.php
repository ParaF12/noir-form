<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductCollection;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ProductController extends Controller
{
    public function index(Request $request): ProductCollection
    {
        $validator = Validator::make($request->all(), [
            'category' => ['nullable', 'string'],
            'size' => ['nullable', 'string'],
            'availability' => ['nullable', 'string', 'in:new,sale,sold-out'],
            'price_min' => ['nullable', 'integer', 'min:0'],
            'price_max' => ['nullable', 'integer', 'min:0'],
            'sort' => ['nullable', 'string', 'in:featured,price_asc,price_desc,newest,name_asc'],
            'per_page' => ['nullable', 'integer', 'between:6,120'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $validated = $validator->validated();

        $query = Product::query();

        if (isset($validated['category'])) {
            $category = $validated['category'];
            if ($category !== 'all') {
                if ($category === 'new') {
                    $query->where('new_arrival', 1);
                } else {
                    $query->where('category', $category);
                }
            }
        }

        if (isset($validated['size'])) {
            $query->whereJsonContains('sizes', $validated['size']);
        }

        if (isset($validated['availability'])) {
            match ($validated['availability']) {
                'new' => $query->where('new_arrival', 1),
                'sale' => $query->where('sale', 1),
                'sold-out' => $query->where('sold_out', 1),
                default => null,
            };
        }

        if (isset($validated['price_min']) || isset($validated['price_max'])) {
            $min = $validated['price_min'] ?? 0;
            $max = $validated['price_max'] ?? PHP_INT_MAX;
            $query->whereBetween('price', [$min, $max]);
        }

        $sort = $validated['sort'] ?? 'featured';
        match ($sort) {
            'featured' => $query->orderByDesc('featured')->orderByDesc('id'),
            'price_asc' => $query->orderBy('price'),
            'price_desc' => $query->orderByDesc('price'),
            'newest' => $query->orderByDesc('created_at')->orderByDesc('id'),
            'name_asc' => $query->orderBy('name'),
            default => $query->orderByDesc('featured')->orderByDesc('id'),
        };

        $perPage = (int) ($validated['per_page'] ?? 12);

        return new ProductCollection($query->paginate($perPage));
    }

    public function show($slugOrId): JsonResponse|ProductResource
    {
        $product = Product::where('slug', $slugOrId)->first();

        if (!$product && ctype_digit((string) $slugOrId)) {
            $product = Product::find((int) $slugOrId);
        }

        if (!$product) {
            return response()->json([
                'error' => 'Product not found',
                'message' => 'The requested product does not exist.',
            ], 404);
        }

        return new ProductResource($product);
    }
}
