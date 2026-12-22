<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class AdminProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            's' => ['nullable', 'string'],
            'category' => ['nullable', 'string'],
            'sale' => ['nullable'],
            'new' => ['nullable'],
            'featured' => ['nullable'],
            'sold_out' => ['nullable'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $validated = $validator->validated();

        $query = Product::query();

        if (isset($validated['s'])) {
            $search = $validated['s'];
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                    ->orWhere('slug', 'like', '%' . $search . '%');
            });
        }

        if (isset($validated['category'])) {
            $query->where('category', $validated['category']);
        }

        if (isset($validated['sale']) && ($validated['sale'] === '1' || $validated['sale'] === 1 || $validated['sale'] === true)) {
            $query->where('sale', 1);
        }

        if (isset($validated['new']) && ($validated['new'] === '1' || $validated['new'] === 1 || $validated['new'] === true)) {
            $query->where('new_arrival', 1);
        }

        if (isset($validated['featured']) && ($validated['featured'] === '1' || $validated['featured'] === 1 || $validated['featured'] === true)) {
            $query->where('featured', 1);
        }

        if (isset($validated['sold_out']) && ($validated['sold_out'] === '1' || $validated['sold_out'] === 1 || $validated['sold_out'] === true)) {
            $query->where('sold_out', 1);
        }

        $query->orderByDesc('id');

        $perPage = (int) ($validated['per_page'] ?? 15);
        $products = $query->paginate($perPage);

        return response()->json([
            'data' => ProductResource::collection($products->items()),
            'links' => [
                'first' => $products->url(1),
                'last' => $products->url($products->lastPage()),
                'prev' => $products->previousPageUrl(),
                'next' => $products->nextPageUrl(),
            ],
            'meta' => [
                'current_page' => $products->currentPage(),
                'from' => $products->firstItem(),
                'last_page' => $products->lastPage(),
                'per_page' => $products->perPage(),
                'to' => $products->lastItem(),
                'total' => $products->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'min:2', 'max:255'],
            'slug' => ['required', 'string', 'min:2', 'max:191', 'unique:products,slug', 'regex:/^[a-z0-9-]+$/'],
            'category' => ['required', 'in:head-wear,outerwear,top-wear,bottom-wear,accessories'],
            'price' => ['required', 'integer', 'min:0', 'max:9999999'],
            'old_price' => ['nullable', 'integer', 'min:0', 'max:9999999'],
            'sale' => ['boolean'],
            'new_arrival' => ['boolean'],
            'featured' => ['boolean'],
            'sold_out' => ['boolean'],
            'gender' => ['sometimes', 'required', 'array'],
            'gender.*' => ['required', 'in:men,women'],
            'sizes' => ['sometimes', 'required', 'array'],
            'sizes.*' => ['required', 'in:R,M,L,XL'],
            'description' => ['nullable', 'string', 'min:1', 'max:65000'],
            'material' => ['nullable', 'string', 'min:1', 'max:65000'],
            'size_fit' => ['nullable', 'string', 'min:1', 'max:65000'],
            'shipping' => ['nullable', 'string', 'min:1', 'max:65000'],
            'images' => ['nullable', 'array'],
            'images.*' => ['nullable', 'string'],
            'gallery_files' => ['nullable', 'array'],
            'gallery_files.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $validated = $validator->validated();

        $images = $validated['images'] ?? [];

        if ($request->hasFile('gallery_files')) {
            $timestamp = time();
            foreach ($request->file('gallery_files') as $index => $file) {
                $extension = $file->getClientOriginalExtension();
                $filename = 'product-' . $timestamp . '-' . $index . '.' . $extension;
                $file->storeAs('products', $filename, 'public');
                $images[] = '/storage/products/' . $filename;
            }
        }

        $product = Product::create([
            'name' => $validated['name'],
            'slug' => $validated['slug'],
            'category' => $validated['category'],
            'price' => $validated['price'],
            'old_price' => $validated['old_price'] ?? null,
            'sale' => $validated['sale'] ?? false,
            'new_arrival' => $validated['new_arrival'] ?? false,
            'featured' => $validated['featured'] ?? false,
            'sold_out' => $validated['sold_out'] ?? false,
            'gender' => $validated['gender'],
            'sizes' => $validated['sizes'],
            'description' => $validated['description'] ?? '',
            'material' => $validated['material'] ?? '',
            'size_fit' => $validated['size_fit'] ?? '',
            'shipping' => $validated['shipping'] ?? '',
            'images' => $images,
        ]);

        return response()->json([
            'data' => new ProductResource($product),
        ], 201);
    }

    public function show($id): JsonResponse
    {
        $product = Product::find($id);

        if (!$product) {
            return response()->json([
                'error' => 'Product not found',
                'message' => 'The requested product does not exist.',
            ], 404);
        }

        return response()->json([
            'data' => new ProductResource($product),
        ]);
    }

    public function update(Request $request, $id): JsonResponse
    {
        $product = Product::find($id);

        if (!$product) {
            return response()->json([
                'error' => 'Product not found',
                'message' => 'The requested product does not exist.',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'min:2', 'max:255'],
            'slug' => ['required', 'string', 'min:2', 'max:191', 'unique:products,slug,' . $product->id, 'regex:/^[a-z0-9-]+$/'],
            'category' => ['required', 'in:head-wear,outerwear,top-wear,bottom-wear,accessories'],
            'price' => ['required', 'integer', 'min:0', 'max:9999999'],
            'old_price' => ['nullable', 'integer', 'min:0', 'max:9999999'],
            'sale' => ['boolean'],
            'new_arrival' => ['boolean'],
            'featured' => ['boolean'],
            'sold_out' => ['boolean'],
            'gender' => ['sometimes', 'required', 'array'],
            'gender.*' => ['required', 'in:men,women'],
            'sizes' => ['sometimes', 'required', 'array'],
            'sizes.*' => ['required', 'in:R,M,L,XL'],
            'description' => ['nullable', 'string', 'min:1', 'max:65000'],
            'material' => ['nullable', 'string', 'min:1', 'max:65000'],
            'size_fit' => ['nullable', 'string', 'min:1', 'max:65000'],
            'shipping' => ['nullable', 'string', 'min:1', 'max:65000'],
            'images' => ['nullable', 'array'],
            'images.*' => ['nullable', 'string'],
            'gallery_files' => ['nullable', 'array'],
            'gallery_files.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $validated = $validator->validated();

        $images = $validated['images'] ?? $product->images ?? [];

        if ($request->hasFile('gallery_files')) {
            $timestamp = time();
            foreach ($request->file('gallery_files') as $index => $file) {
                $extension = $file->getClientOriginalExtension();
                $filename = 'product-' . $timestamp . '-' . $index . '.' . $extension;
                $file->storeAs('products', $filename, 'public');
                $images[] = '/storage/products/' . $filename;
            }
        }

        $product->update([
            'name' => $validated['name'],
            'slug' => $validated['slug'],
            'category' => $validated['category'],
            'price' => $validated['price'],
            'old_price' => $validated['old_price'] ?? $product->old_price,
            'sale' => isset($validated['sale']) ? (bool) $validated['sale'] : $product->sale,
            'new_arrival' => isset($validated['new_arrival']) ? (bool) $validated['new_arrival'] : $product->new_arrival,
            'featured' => isset($validated['featured']) ? (bool) $validated['featured'] : $product->featured,
            'sold_out' => isset($validated['sold_out']) ? (bool) $validated['sold_out'] : $product->sold_out,
            'gender' => $validated['gender'] ?? $product->gender,
            'sizes' => $validated['sizes'] ?? $product->sizes,
            'description' => $validated['description'] ?? $product->description,
            'material' => $validated['material'] ?? $product->material,
            'size_fit' => $validated['size_fit'] ?? $product->size_fit,
            'shipping' => $validated['shipping'] ?? $product->shipping,
            'images' => $images,
        ]);

        return response()->json([
            'data' => new ProductResource($product),
        ]);
    }

    public function destroy($id): JsonResponse
    {
        $product = Product::find($id);

        if (!$product) {
            return response()->json([
                'error' => 'Product not found',
                'message' => 'The requested product does not exist.',
            ], 404);
        }

        $product->delete();

        return response()->json([
            'data' => [
                'deleted' => true,
                'id' => (int) $id,
            ],
        ]);
    }
}
