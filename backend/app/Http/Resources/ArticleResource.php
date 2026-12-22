<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ArticleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'category' => $this->category,
            'featured' => (bool) $this->featured,
            'excerpt' => $this->excerpt,
            'cover_image' => $this->cover_image,
            'hero_image' => $this->hero_image,
            'published_at' => $this->published_at?->toIso8601String(),
            'author' => $this->author ?? [],
            'content' => $this->content ?? [],
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
