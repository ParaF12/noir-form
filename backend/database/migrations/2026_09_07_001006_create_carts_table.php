<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('carts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete()->index();
            $table->string('guest_token', 36)->nullable()->index();
            $table->timestamps();

            $table->unique(['user_id', 'guest_token']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('carts');
    }
};
