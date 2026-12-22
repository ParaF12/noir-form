<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number', 32)->unique()->index();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete()->index();
            $table->string('guest_token', 36)->nullable()->index();

            $table->string('email', 191)->index();
            $table->string('phone', 50)->nullable();

            $table->string('ship_first_name', 100);
            $table->string('ship_last_name', 100);
            $table->string('ship_company', 100)->nullable();
            $table->string('ship_address', 255);
            $table->string('ship_city', 100);
            $table->string('ship_state', 100)->nullable();
            $table->string('ship_country', 2)->default('TH');
            $table->string('ship_postcode', 20)->nullable();

            $table->string('bill_first_name', 100)->nullable();
            $table->string('bill_last_name', 100)->nullable();
            $table->string('bill_company', 100)->nullable();
            $table->string('bill_address', 255)->nullable();
            $table->string('bill_city', 100)->nullable();
            $table->string('bill_state', 100)->nullable();
            $table->string('bill_country', 2)->nullable();
            $table->string('bill_postcode', 20)->nullable();
            $table->string('bill_phone', 50)->nullable();

            $table->unsignedInteger('subtotal');
            $table->unsignedInteger('shipping');
            $table->unsignedInteger('total');

            $table->string('payment_method', 50)->default('bank_transfer');
            $table->string('payment_slip_path', 500)->nullable();
            $table->json('bank_transfer_details')->nullable();

            $table->string('status', 30)->default('pending_payment')->index();
            $table->text('order_notes')->nullable();

            $table->timestamp('paid_at')->nullable();
            $table->timestamp('shipped_at')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
