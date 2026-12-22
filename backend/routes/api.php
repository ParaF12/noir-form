<?php declare(strict_types=1);

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Auth (public + sanctum protected)
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    Route::post('/register', [\App\Http\Controllers\Api\AuthController::class, 'register']);
    Route::post('/login', [\App\Http\Controllers\Api\AuthController::class, 'login']);
    Route::post('/forgot-password', [\App\Http\Controllers\Api\AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [\App\Http\Controllers\Api\AuthController::class, 'resetPassword']);
});

Route::prefix('auth')->middleware('auth:sanctum')->group(function () {
    Route::get('/me', [\App\Http\Controllers\Api\AuthController::class, 'me']);
    Route::post('/logout', [\App\Http\Controllers\Api\AuthController::class, 'logout']);
});

/*
|--------------------------------------------------------------------------
| Public Catalogue
|--------------------------------------------------------------------------
*/
Route::prefix('products')->name('products.')->group(function () {
    Route::get('/', [\App\Http\Controllers\Api\ProductController::class, 'index'])->name('index');
    Route::get('/{slugOrId}', [\App\Http\Controllers\Api\ProductController::class, 'show'])->name('show');
});

Route::prefix('articles')->name('articles.')->group(function () {
    Route::get('/', [\App\Http\Controllers\Api\ArticleController::class, 'index'])->name('index');
    Route::get('/{slugOrId}', [\App\Http\Controllers\Api\ArticleController::class, 'show'])->name('show');
});

Route::prefix('seasons')->name('seasons.')->group(function () {
    Route::get('/', [\App\Http\Controllers\Api\SeasonController::class, 'index'])->name('index');
    Route::get('/{slugOrId}', [\App\Http\Controllers\Api\SeasonController::class, 'show'])->name('show');
});

Route::get('/config/constants', [\App\Http\Controllers\Api\ConfigController::class, 'constants'])->name('config.constants');
Route::post('/contact', [\App\Http\Controllers\Api\ContactController::class, 'store'])->name('contact.store');

/*
|--------------------------------------------------------------------------
| Authenticated: Me (addresses, orders)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me/addresses', [\App\Http\Controllers\Api\AuthController::class, 'addresses'])->name('me.addresses');
    Route::put('/me/addresses', [\App\Http\Controllers\Api\AuthController::class, 'updateAddresses'])->name('me.addresses.update');
    Route::get('/me/orders', [\App\Http\Controllers\Api\AuthController::class, 'orders'])->name('me.orders');
});

/*
|--------------------------------------------------------------------------
| Cart (guest token OR authenticated) — same controller via Request header X-Guest-Token
|--------------------------------------------------------------------------
*/
Route::prefix('cart')->name('cart.')->group(function () {
    Route::get('/', [\App\Http\Controllers\Api\CartController::class, 'index'])->name('index');
    Route::post('/', [\App\Http\Controllers\Api\CartController::class, 'store'])->name('store');
    Route::put('/{itemId}', [\App\Http\Controllers\Api\CartController::class, 'update'])->name('update')->whereNumber('itemId');
    Route::delete('/{itemId}', [\App\Http\Controllers\Api\CartController::class, 'destroyItem'])->name('destroy.item')->whereNumber('itemId');
    Route::delete('/', [\App\Http\Controllers\Api\CartController::class, 'clearAll'])->name('clear');
});

/*
|--------------------------------------------------------------------------
| Checkout + public order status
|--------------------------------------------------------------------------
*/
Route::post('/checkout/submit', [\App\Http\Controllers\Api\CheckoutController::class, 'submit'])->name('checkout.submit');
Route::post('/checkout', [\App\Http\Controllers\Api\CheckoutController::class, 'submit'])->name('checkout.submitLegacy');
Route::get('/orders/{orderNumber}/status', [\App\Http\Controllers\Api\OrderStatusController::class, 'show'])->name('orders.status');

/*
|--------------------------------------------------------------------------
| Admin (Sanctum authenticated + role=admin only)
|--------------------------------------------------------------------------
*/
Route::prefix('admin')
    ->name('admin.')
    ->middleware(['auth:sanctum', 'admin'])
    ->group(function () {
        // Products CRUD
        Route::prefix('products')->name('products.')->group(function () {
            Route::get('/', [\App\Http\Controllers\Api\Admin\AdminProductController::class, 'index'])->name('index');
            Route::post('/', [\App\Http\Controllers\Api\Admin\AdminProductController::class, 'store'])->name('store');
            Route::get('/{id}', [\App\Http\Controllers\Api\Admin\AdminProductController::class, 'show'])->name('show')->whereNumber('id');
            Route::put('/{id}', [\App\Http\Controllers\Api\Admin\AdminProductController::class, 'update'])->name('update')->whereNumber('id');
            Route::delete('/{id}', [\App\Http\Controllers\Api\Admin\AdminProductController::class, 'destroy'])->name('destroy')->whereNumber('id');
        });

        // Articles CRUD
        Route::prefix('articles')->name('articles.')->group(function () {
            Route::get('/', [\App\Http\Controllers\Api\Admin\AdminArticleController::class, 'index'])->name('index');
            Route::post('/', [\App\Http\Controllers\Api\Admin\AdminArticleController::class, 'store'])->name('store');
            Route::get('/{id}', [\App\Http\Controllers\Api\Admin\AdminArticleController::class, 'show'])->name('show')->whereNumber('id');
            Route::put('/{id}', [\App\Http\Controllers\Api\Admin\AdminArticleController::class, 'update'])->name('update')->whereNumber('id');
            Route::delete('/{id}', [\App\Http\Controllers\Api\Admin\AdminArticleController::class, 'destroy'])->name('destroy')->whereNumber('id');
        });

        // Seasons CRUD
        Route::prefix('seasons')->name('seasons.')->group(function () {
            Route::get('/', [\App\Http\Controllers\Api\Admin\AdminSeasonController::class, 'index'])->name('index');
            Route::post('/', [\App\Http\Controllers\Api\Admin\AdminSeasonController::class, 'store'])->name('store');
            Route::get('/{id}', [\App\Http\Controllers\Api\Admin\AdminSeasonController::class, 'show'])->name('show')->whereNumber('id');
            Route::put('/{id}', [\App\Http\Controllers\Api\Admin\AdminSeasonController::class, 'update'])->name('update')->whereNumber('id');
            Route::delete('/{id}', [\App\Http\Controllers\Api\Admin\AdminSeasonController::class, 'destroy'])->name('destroy')->whereNumber('id');
        });

        // Orders (list/show + PATCH status FSM — {id} accepts numeric id OR order_number string)
        Route::prefix('orders')->name('orders.')->group(function () {
            Route::get('/', [\App\Http\Controllers\Api\Admin\AdminOrderController::class, 'index'])->name('index');
            Route::get('/{id}', [\App\Http\Controllers\Api\Admin\AdminOrderController::class, 'show'])->name('show');
            Route::patch('/{id}/status', [\App\Http\Controllers\Api\Admin\AdminOrderController::class, 'updateStatus'])->name('status.update');
        });

        // Config (pricing, store, bank) + season hero upload
        Route::prefix('config')->name('config.')->group(function () {
            Route::get('/', [\App\Http\Controllers\Api\Admin\AdminConfigController::class, 'index'])->name('index');
            Route::put('/', [\App\Http\Controllers\Api\Admin\AdminConfigController::class, 'update'])->name('update');
            Route::post('/season-hero', [\App\Http\Controllers\Api\Admin\AdminConfigController::class, 'uploadSeasonHero'])->name('season-hero');
        });

        // Messages (read-only list/show + PATCH mark-read — {id} accepts numeric id OR reference string)
        Route::prefix('messages')->name('messages.')->group(function () {
            Route::get('/', [\App\Http\Controllers\Api\Admin\AdminMessageController::class, 'index'])->name('index');
            Route::get('/{id}', [\App\Http\Controllers\Api\Admin\AdminMessageController::class, 'show'])->name('show');
            Route::patch('/{id}/read', [\App\Http\Controllers\Api\Admin\AdminMessageController::class, 'markRead'])->name('read');
            Route::patch('/{id}/mark-read', [\App\Http\Controllers\Api\Admin\AdminMessageController::class, 'markRead'])->name('mark-read');
        });
    });

// End of routes.

