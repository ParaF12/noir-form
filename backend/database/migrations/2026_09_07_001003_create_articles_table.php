<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('articles', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 191)->unique()->index();
            $table->string('title', 255);
            $table->string('category', 60)->index();
            $table->boolean('featured')->default(false)->index();
            $table->text('excerpt')->nullable();
            $table->json('author');
            $table->json('content');
            $table->string('cover_image', 500)->nullable();
            $table->string('hero_image', 500)->nullable();
            $table->timestamp('published_at')->nullable()->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('articles');
    }
};
