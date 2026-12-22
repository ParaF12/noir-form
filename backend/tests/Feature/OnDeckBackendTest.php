<?php declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class OnDeckBackendTest extends TestCase
{
    use RefreshDatabase;

    public function setUp(): void
    {
        parent::setUp();
        $this->seed([
            \Database\Seeders\AdminUserSeeder::class,
            \Database\Seeders\ProductsSeeder::class,
            \Database\Seeders\ArticlesSeeder::class,
            \Database\Seeders\SiteConfigSeeder::class,
            \Database\Seeders\OrdersSeeder::class,
        ]);
    }

    private function adminToken(): string
    {
        $admin = User::where('email', 'admin@ondeck.test')->first();
        if (!$admin) {
            $admin = User::create([
                'first_name' => 'Admin',
                'last_name'  => 'User',
                'email'      => 'admin@ondeck.test',
                'password'   => Hash::make('password1234'),
                'role'       => 'admin',
                'email_verified_at' => now(),
            ]);
        }
        return $admin->createToken('test-admin')->plainTextToken;
    }

    private function customerToken(): string
    {
        $c = User::create([
            'first_name' => 'Cust',
            'last_name'  => 'User',
            'email'      => 'phpunit-cust@x.com',
            'password'   => Hash::make('Secret@1234'),
            'role'       => 'customer',
            'email_verified_at' => now(),
        ]);
        return $c->createToken('test-cust')->plainTextToken;
    }

    public function test_public_products_index_200_pagination_total_22(): void
    {
        $resp = $this->getJson('/api/products');
        $resp->assertOk();
        $resp->assertJsonStructure(['data', 'links', 'meta']);
        $this->assertSame(22, $resp->json('meta.total'));
        $this->assertSame(12, $resp->json('meta.per_page'));
    }

    public function test_public_products_filters_category_and_size(): void
    {
        $resp = $this->getJson('/api/products?category=accessories');
        $resp->assertOk();
        foreach ($resp->json('data') as $p) {
            $this->assertSame('accessories', $p['category']);
        }
        $resp = $this->getJson('/api/products?category=new');
        $resp->assertOk();
        foreach ($resp->json('data') as $p) {
            $this->assertTrue($p['new_arrival']);
        }
        $resp = $this->getJson('/api/products?size=XL');
        $resp->assertOk();
        $this->assertGreaterThan(0, count($resp->json('data')));
    }

    public function test_public_product_show_slug_and_404(): void
    {
        $resp = $this->getJson('/api/products/oversized-denim-jacket');
        $resp->assertOk()
            ->assertJsonPath('data.slug', 'oversized-denim-jacket')
            ->assertJsonPath('data.id', 1);
        $this->assertIsArray($resp->json('data.images'));
        $this->assertGreaterThan(0, count($resp->json('data.images')));

        $this->getJson('/api/products/nope-nope-999')->assertStatus(404);
    }

    public function test_public_articles_total_6_and_filters(): void
    {
        $resp = $this->getJson('/api/articles');
        $resp->assertOk();
        $this->assertSame(6, $resp->json('meta.total'));
        $resp = $this->getJson('/api/articles?featured=1');
        $resp->assertOk();
        foreach ($resp->json('data') as $a) {
            $this->assertTrue($a['featured']);
        }
    }

    public function test_public_article_show_author_and_content_blocks(): void
    {
        $resp = $this->getJson('/api/articles/the-monochrome-renaissance');
        $resp->assertOk();
        $this->assertSame('Elena Vanevaar', $resp->json('data.author.name'));
        $this->assertGreaterThanOrEqual(5, count($resp->json('data.content')));
    }

    public function test_public_config_constants_pricing_and_categories(): void
    {
        $resp = $this->getJson('/api/config/constants');
        $resp->assertOk();
        $this->assertSame(5250, $resp->json('data.pricing.free_shipping_threshold_baht'));
        $this->assertSame(525, $resp->json('data.pricing.flat_shipping_cost_baht'));
        $this->assertSame('THB', $resp->json('data.pricing.currency'));
        $this->assertSame(['R','M','L','XL'], $resp->json('data.product_sizes'));
        $this->assertCount(7, $resp->json('data.product_categories'));
    }

    public function test_public_contact_returns_msg_reference(): void
    {
        $resp = $this->postJson('/api/contact', [
            'first_name' => 'PHPUnit',
            'last_name'  => 'Tester',
            'email'      => 'phpunit@x.com',
            'phone'      => '0810001111',
            'subject'    => 'PHPUnit contact subject',
            'message'    => 'This is a PHPUnit message body longer than minimum character limit hello.',
            'terms'      => '1',
        ]);
        $resp->assertStatus(201);
        $ref = $resp->json('data.reference');
        $this->assertNotEmpty($ref);
        $this->assertStringStartsWith('MSG-', $ref);
        $this->assertSame(10, strlen($ref));

        // Invalid (missing terms, too short message)
        $resp = $this->postJson('/api/contact', [
            'first_name' => 'X', 'last_name' => 'X', 'email' => 'x@x.com', 'subject' => 'X', 'message' => 'short',
        ]);
        $resp->assertStatus(422);
    }

    public function test_auth_register_login_and_me(): void
    {
        $resp = $this->postJson('/api/auth/register', [
            'first_name' => 'Php', 'last_name' => 'Unit',
            'email' => 'php-unique@x.com',
            'password' => 'Secret@1234', 'password_confirmation' => 'Secret@1234',
        ]);
        $resp->assertStatus(201);
        $token = $resp->json('data.token');
        $this->assertNotEmpty($token);
        $this->assertSame('customer', $resp->json('data.user.role'));

        // me with token → 200
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.user.email', 'php-unique@x.com');

        // Reset auth state: nullify cached users on all guards (DO NOT call forgetGuards
        // because it corrupts the session guard that Auth::attempt() needs later).
        foreach (['sanctum','web','api'] as $g) {
            try {
                $guard = auth()->guard($g);
                if (method_exists($guard, 'logout')) { $guard->logout(); }
                if (method_exists($guard, 'forgetUser')) { $guard->forgetUser(); }
                if (method_exists($guard, 'setUser')) { $guard->setUser(null); }
            } catch (\Throwable $e) {}
        }
        $this->flushHeaders();

        // me without token → 401
        $this->getJson('/api/auth/me')->assertStatus(401);

        // login valid (LAST — session guard cached admin won't affect prior assertions)
        $resp = $this->postJson('/api/auth/login', [
            'email' => 'admin@ondeck.test', 'password' => 'password1234',
        ]);
        $resp->assertOk();
        $this->assertNotEmpty($resp->json('data.token'));
    }

    private function resetAuthContext(): void
    {
        foreach (['sanctum','web','api'] as $g) {
            try {
                $guard = auth()->guard($g);
                if (method_exists($guard, 'logout')) { $guard->logout(); }
                if (method_exists($guard, 'forgetUser')) { $guard->forgetUser(); }
                if (method_exists($guard, 'setUser')) { $guard->setUser(null); }
            } catch (\Throwable $e) {}
        }
        $this->flushHeaders();
    }

    public function test_admin_gate_401_and_403(): void
    {
        // 401 no token
        $this->resetAuthContext();
        $this->getJson('/api/admin/products')->assertStatus(401);

        // 403 customer token
        $this->resetAuthContext();
        $custTok = $this->customerToken();
        $this->withHeader('Authorization', 'Bearer '.$custTok)
            ->getJson('/api/admin/products')->assertStatus(403);

        // 200 admin token
        $this->resetAuthContext();
        $this->withHeader('Authorization', 'Bearer '.$this->adminToken())
            ->getJson('/api/admin/products')->assertOk();
    }

    public function test_cart_service_math_shipping_flat_and_free(): void
    {
        // Guest cart: add product id 1 (price 6600) * 2 → subtotal 13200 ≥5250 → FREE
        $resp = $this->postJson('/api/cart', [
            'product_id' => 1, 'size' => 'M', 'qty' => 2,
        ]);
        $resp->assertStatus(201);
        $this->assertSame(0, $resp->json('data.summary.shipping'));
        $this->assertSame(13200, $resp->json('data.summary.subtotal'));
        $this->assertSame(13200, $resp->json('data.summary.total'));
        $gt = $resp->json('data.summary.guest_token');
        $this->assertNotEmpty($gt);

        // New guest cart: product Socks (price 1050, but id=18 sold out, use id=10 beanie 2050)
        $resp = $this->postJson('/api/cart', ['product_id' => 10, 'size' => 'R', 'qty' => 2]);
        $resp->assertStatus(201);
        // 2 × 2050 = 4100 < 5250 → flat 525
        $this->assertSame(4100, $resp->json('data.summary.subtotal'));
        $this->assertSame(525, $resp->json('data.summary.shipping'));
        $this->assertSame(4100 + 525, $resp->json('data.summary.total'));

        // Invalid: add sold out item id=18
        $resp = $this->postJson('/api/cart', ['product_id' => 18, 'size' => 'M', 'qty' => 1]);
        $resp->assertStatus(422);
    }

    public function test_cart_clear_and_item_update(): void
    {
        $resp = $this->postJson('/api/cart', ['product_id' => 2, 'size' => 'L', 'qty' => 1]);
        $resp->assertStatus(201);
        $gt = $resp->json('data.summary.guest_token');
        $itemId = $resp->json('data.item.id');

        // Update qty to 0 → removes
        $resp = $this->withHeader('X-Guest-Token', $gt)
            ->putJson("/api/cart/{$itemId}", ['qty' => 0]);
        $resp->assertOk();
        $this->assertSame(0, $resp->json('data.summary.total_items'));
    }

    public function test_checkout_submit_creates_order_and_status_endpoint(): void
    {
        // Populate guest cart — FIRST post creates the token; carry it for every subsequent call
        $resp = $this->postJson('/api/cart', ['product_id' => 3, 'size' => 'M', 'qty' => 1]); // Trouser 4500
        $resp->assertStatus(201);
        $gt = $resp->json('data.summary.guest_token');
        $this->assertNotEmpty($gt);

        $this->withHeader('X-Guest-Token', $gt)
            ->postJson('/api/cart', ['product_id' => 7, 'size' => 'L', 'qty' => 1])
            ->assertStatus(201); // Sweater 4850 → total subtotal 9350 FREE shipping

        $slip = UploadedFile::fake()->image('slip.jpg', 400, 200)->size(120);
        $orderEmail = 'phpunit-checkout@x.com';
        $resp = $this->withHeader('X-Guest-Token', $gt)
            ->postJson('/api/checkout/submit', [
                'first_name' => 'Chai',
                'last_name'  => 'Noodle',
                'email'      => $orderEmail,
                'phone'      => '0818888888',
                'address'    => '456 Silom Road',
                'city'       => 'Bangkok',
                'country'    => 'TH',
                'postcode'   => '10500',
                'payment_method' => 'bank_transfer',
                'terms'      => '1',
                'billing_same' => '1',
                'order_notes' => 'Leave with doorman.',
                'payment_slip' => $slip,
            ]);
        $resp->assertStatus(201);
        $num = $resp->json('data.order_number');
        $this->assertStringStartsWith('ONDECK-', $num);
        $this->assertSame(4500 + 4850, $resp->json('data.subtotal'));
        $this->assertSame(0, $resp->json('data.shipping')); // 9350 ≥ 5250 → FREE
        $this->assertSame('pending_payment', $resp->json('data.status'));

        // Order status 403 no auth
        $this->getJson("/api/orders/{$num}/status")->assertStatus(403);
        // Order status 403 wrong email
        $this->withHeader('X-Order-Email', 'wrong@x.com')
            ->getJson("/api/orders/{$num}/status")->assertStatus(403);
        // Order status 200 correct email
        $this->withHeader('X-Order-Email', $orderEmail)
            ->getJson("/api/orders/{$num}/status")
            ->assertOk()
            ->assertJsonPath('data.status', 'pending_payment')
            ->assertJsonPath('data.shipping_snapshot.ship_city', 'Bangkok')
            ->assertJsonCount(2, 'data.items');

        // Cart is cleared post checkout
        $this->withHeader('X-Guest-Token', $gt)
            ->getJson('/api/cart')
            ->assertJsonPath('data.total_items', 0);
    }

    public function test_admin_orders_fsm_transitions_valid_and_invalid(): void
    {
        // Create order via controller like above — carry guest token across cart + checkout
        $resp = $this->postJson('/api/cart', ['product_id' => 4, 'size' => 'R', 'qty' => 1]); // Wool Coat 8700
        $resp->assertStatus(201);
        $gt = $resp->json('data.summary.guest_token');
        $this->assertNotEmpty($gt);
        $slip = UploadedFile::fake()->image('s.jpg');
        $resp = $this->withHeader('X-Guest-Token', $gt)
            ->postJson('/api/checkout/submit', [
                'first_name'=>'Alpha','last_name'=>'Beta','email'=>'fsm-order@x.com','phone'=>'0810001111',
                'address'=>'123 Example Road','city'=>'Bangkok','state'=>'Bangkok',
                'country'=>'TH','postcode'=>'10500','payment_method'=>'bank_transfer','terms'=>'1','billing_same'=>'1',
                'payment_slip'=>$slip,
            ]);
        $resp->assertStatus(201);
        $orderNum = $resp->json('data.order_number');
        $order = \App\Models\Order::where('order_number', $orderNum)->first();
        $this->assertNotNull($order);
        $oid = $order->id;
        $tok = $this->adminToken();

        // INVALID pending_payment → delivered
        $this->withHeader('Authorization','Bearer '.$tok)
            ->patchJson("/api/admin/orders/{$oid}/status", ['status'=>'delivered'])
            ->assertStatus(422)
            ->assertJsonPath('error', 'invalid_transition');

        // VALID pending_payment → paid
        $this->withHeader('Authorization','Bearer '.$tok)
            ->patchJson("/api/admin/orders/{$oid}/status", ['status'=>'paid'])
            ->assertOk()
            ->assertJsonPath('data.status', 'paid')
            ->assertJsonPath('data.paid_at', fn ($v) => !empty($v));

        // INVALID paid → delivered
        $this->withHeader('Authorization','Bearer '.$tok)
            ->patchJson("/api/admin/orders/{$oid}/status", ['status'=>'delivered'])
            ->assertStatus(422);

        // VALID paid → shipped → delivered
        $this->withHeader('Authorization','Bearer '.$tok)
            ->patchJson("/api/admin/orders/{$oid}/status", ['status'=>'shipped'])
            ->assertOk();
        $this->withHeader('Authorization','Bearer '.$tok)
            ->patchJson("/api/admin/orders/{$oid}/status", ['status'=>'delivered'])
            ->assertOk()
            ->assertJsonPath('data.status', 'delivered');

        // Terminal delivered → cancelled INVALID
        $this->withHeader('Authorization','Bearer '.$tok)
            ->patchJson("/api/admin/orders/{$oid}/status", ['status'=>'cancelled'])
            ->assertStatus(422);
    }

    public function test_cors_preflight_options_products_204(): void
    {
        $request = \Illuminate\Http\Request::create('/api/products', 'OPTIONS', [], [], [], [
            'HTTP_ORIGIN' => 'http://localhost:5173',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'Authorization, X-Guest-Token, Content-Type',
        ]);
        $resp = $this->app->handle($request);
        $this->assertSame(204, $resp->getStatusCode());
        $this->assertNotEmpty($resp->headers->get('Access-Control-Allow-Origin'));
        $this->assertNotEmpty($resp->headers->get('Access-Control-Allow-Methods'));
    }

    public function test_admin_products_crud_create_update_delete(): void
    {
        $tok = $this->adminToken();

        $resp = $this->withHeader('Authorization','Bearer '.$tok)
            ->postJson('/api/admin/products', [
                'name' => 'PHPUnit Beanie',
                'slug' => 'phpunit-beanie-9999',
                'category' => 'head-wear',
                'price' => 1000,
                'gender' => ['men','women'],
                'sizes' => ['R','M','L','XL'],
                'description' => 'A test product from phpunit',
                'material' => '100% wool',
                'size_fit' => 'True to size',
                'shipping' => 'Standard shipping',
            ]);
        $resp->assertStatus(201);
        $id = $resp->json('data.id');

        // Update partial (no description/material/size_fit/shipping) → preserve existing
        $resp = $this->withHeader('Authorization','Bearer '.$tok)
            ->putJson("/api/admin/products/{$id}", [
                'name' => 'PHPUnit Beanie Updated',
                'slug' => 'phpunit-beanie-9999',
                'category' => 'head-wear',
                'price' => 1200,
            ]);
        $resp->assertOk()
            ->assertJsonPath('data.price', 1200)
            ->assertJsonPath('data.description', 'A test product from phpunit') // preserved
            ->assertJsonPath('data.material', '100% wool');

        // Delete
        $resp = $this->withHeader('Authorization','Bearer '.$tok)
            ->deleteJson("/api/admin/products/{$id}");
        $resp->assertOk()
            ->assertJsonPath('data.deleted', true)
            ->assertJsonPath('data.id', $id);
    }

    public function test_admin_config_get_and_put(): void
    {
        $tok = $this->adminToken();
        $this->withHeader('Authorization','Bearer '.$tok)
            ->getJson('/api/admin/config')
            ->assertOk()
            ->assertJsonPath('data.free_shipping_threshold_baht', 5250);

        $this->withHeader('Authorization','Bearer '.$tok)
            ->putJson('/api/admin/config', [
                'free_shipping_threshold_baht' => 7000,
                'flat_shipping_cost_baht' => 700,
                'store_name' => 'OnDeck Global',
                'store_email' => 'updated@ondeck.test',
                'store_phone' => '029990000',
                'bank_transfer_details' => ['bank'=>'KBank','account_no'=>'123','account_holder'=>'X Co'],
            ])->assertOk()
            ->assertJsonPath('data.free_shipping_threshold_baht', 7000)
            ->assertJsonPath('data.flat_shipping_cost_baht', 700)
            ->assertJsonPath('data.bank_transfer_details.bank', 'KBank');
    }
}
