<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'category' => $this->category,
            'price' => (int) $this->price,
            'old_price' => $this->old_price,
            'sale' => (bool) $this->sale,
            'new_arrival' => (bool) $this->new_arrival,
            'featured' => (bool) $this->featured,
            'sold_out' => (bool) $this->sold_out,
            'gender' => $this->gender ?? [],
            'sizes' => $this->sizes ?? [],
            'description' => $this->description,
            'material' => $this->material,
            'size_fit' => $this->size_fit,
            'shipping' => $this->shipping,
            'images' => $this->images ?? [],
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
