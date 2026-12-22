<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 191)->unique()->index();
            $table->string('category', 60)->index();
            $table->string('name', 255);
            $table->text('description');
            $table->string('material', 255)->nullable();
            $table->text('size_fit')->nullable();
            $table->text('shipping')->nullable();
            $table->json('gender');
            $table->json('sizes');
            $table->json('images');
            $table->unsignedInteger('price');
            $table->unsignedInteger('old_price')->nullable();
            $table->boolean('sale')->default(false)->index();
            $table->boolean('new_arrival')->default(false)->index();
            $table->boolean('featured')->default(false)->index();
            $table->boolean('sold_out')->default(false)->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
