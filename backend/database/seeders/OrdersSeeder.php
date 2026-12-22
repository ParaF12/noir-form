<?php declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Database\Seeder;

class OrdersSeeder extends Seeder
{
    public function run(): void
    {
        $products = Product::query()->take(4)->get();
        $fallbacks = collect([
            (object)['id' => null, 'name' => 'Oversized Denim Jacket', 'slug' => 'oversized-denim-jacket', 'price' => 6600],
            (object)['id' => null, 'name' => 'Heavyweight Cotton T-Shirt', 'slug' => 'heavyweight-cotton-tshirt', 'price' => 2750],
            (object)['id' => null, 'name' => 'Wool Blend Long Coat', 'slug' => 'wool-blend-long-coat', 'price' => 9800],
            (object)['id' => null, 'name' => 'Canvas Minimal Tote Bag', 'slug' => 'canvas-minimal-tote-bag', 'price' => 2400],
        ]);
        if ($products->count() < 4) {
            $existing = collect($products->all());
            $need = 4 - $existing->count();
            $padded = $existing->merge($fallbacks->take($need));
            $productRefs = collect([
                0 => $padded[0],
                1 => $padded[1],
                2 => $padded[2],
                3 => $padded[3],
            ]);
        } else {
            $vals = $products->values();
            $productRefs = collect([
                0 => $vals[0],
                1 => $vals[1],
                2 => $vals[2],
                3 => $vals[3],
            ]);
        }
        $samples = [
            [
                'num' => 'ONDECK-100001',
                'status' => 'pending_payment',
                'email' => 'customer-pending@ondeck.test',
                'phone' => '0810000001',
                'ship' => ['first_name' => 'Anong', 'last_name' => 'Srisuwan', 'address' => '123 Sukhumvit Rd', 'city' => 'Bangkok', 'postcode' => '10110'],
                'bill' => ['first_name' => 'Anong', 'last_name' => 'Srisuwan', 'address' => '123 Sukhumvit Rd', 'city' => 'Bangkok', 'postcode' => '10110'],
                'items' => [['ref' => 0, 'size' => 'M', 'qty' => 1]],
                'paid' => null, 'shipped' => null, 'delivered' => null, 'cancelled' => null,
            ],
            [
                'num' => 'ONDECK-100002',
                'status' => 'paid',
                'email' => 'customer-paid@ondeck.test',
                'phone' => '0810000002',
                'ship' => ['first_name' => 'Somchai', 'last_name' => 'Prasert', 'address' => '45 Silom Rd', 'city' => 'Bangkok', 'postcode' => '10500'],
                'bill' => ['first_name' => 'Somchai', 'last_name' => 'Prasert', 'address' => '45 Silom Rd', 'city' => 'Bangkok', 'postcode' => '10500'],
                'items' => [['ref' => 1, 'size' => 'L', 'qty' => 2]],
                'paid' => '-2 days', 'shipped' => null, 'delivered' => null, 'cancelled' => null,
            ],
            [
                'num' => 'ONDECK-100003',
                'status' => 'shipped',
                'email' => 'customer-shipped@ondeck.test',
                'phone' => '0810000003',
                'ship' => ['first_name' => 'Natcha', 'last_name' => 'Wong', 'address' => '99 Phahonyothin', 'city' => 'Bangkok', 'postcode' => '10400'],
                'bill' => ['first_name' => 'Natcha', 'last_name' => 'Wong', 'address' => '99 Phahonyothin', 'city' => 'Bangkok', 'postcode' => '10400'],
                'items' => [['ref' => 2, 'size' => 'R', 'qty' => 1]],
                'paid' => '-5 days', 'shipped' => '-1 day', 'delivered' => null, 'cancelled' => null,
            ],
            [
                'num' => 'ONDECK-100004',
                'status' => 'delivered',
                'email' => 'customer-done@ondeck.test',
                'phone' => '0810000004',
                'ship' => ['first_name' => 'May', 'last_name' => 'Tanaka', 'address' => '8 Rama IX', 'city' => 'Bangkok', 'postcode' => '10310'],
                'bill' => ['first_name' => 'May', 'last_name' => 'Tanaka', 'address' => '8 Rama IX', 'city' => 'Bangkok', 'postcode' => '10310'],
                'items' => [['ref' => 0, 'size' => 'XL', 'qty' => 1], ['ref' => 3, 'size' => 'M', 'qty' => 1]],
                'paid' => '-14 days', 'shipped' => '-10 days', 'delivered' => '-8 days', 'cancelled' => null,
            ],
        ];
        foreach ($samples as $s) {
            $subtotal = 0;
            $orderItems = [];
            foreach ($s['items'] as $it) {
                $p = $productRefs->get((int) $it['ref']);
                $lineUnit = (int) ($p->price ?? 1500);
                $lineTotal = $lineUnit * (int) $it['qty'];
                $subtotal += $lineTotal;
                $orderItems[] = [
                    'product_id' => $p->id ?? null,
                    'product_name' => (string) ($p->name ?? 'Product'),
                    'product_slug' => (string) ($p->slug ?? ''),
                    'size' => $it['size'],
                    'qty' => (int) $it['qty'],
                    'unit_price' => $lineUnit,
                ];
            }
            $shipping = $subtotal >= 5250 ? 0 : 525;
            $total = $subtotal + $shipping;
            $order = Order::create([
                'order_number' => $s['num'],
                'user_id' => null,
                'guest_token' => 'seeded-' . strtolower($s['num']),
                'email' => $s['email'],
                'phone' => $s['phone'],
                'ship_first_name' => $s['ship']['first_name'],
                'ship_last_name' => $s['ship']['last_name'],
                'ship_company' => null,
                'ship_address' => $s['ship']['address'],
                'ship_city' => $s['ship']['city'],
                'ship_state' => 'Bangkok Metropolis',
                'ship_country' => 'TH',
                'ship_postcode' => $s['ship']['postcode'],
                'bill_first_name' => $s['bill']['first_name'],
                'bill_last_name' => $s['bill']['last_name'],
                'bill_company' => null,
                'bill_address' => $s['bill']['address'],
                'bill_city' => $s['bill']['city'],
                'bill_state' => 'Bangkok Metropolis',
                'bill_country' => 'TH',
                'bill_postcode' => $s['bill']['postcode'],
                'bill_phone' => $s['phone'],
                'subtotal' => $subtotal,
                'shipping' => $shipping,
                'total' => $total,
                'payment_method' => 'bank_transfer',
                'payment_slip_path' => null,
                'bank_transfer_details' => [
                    'bank' => 'Bangkok Bank',
                    'account_no' => '123-4-56789-0',
                    'account_holder' => 'OnDeck Global Co., Ltd.',
                    'branch' => 'Siam Square',
                    'promptpay_id' => '0105561123456',
                ],
                'status' => $s['status'],
                'order_notes' => 'Seeded order for admin dashboard testing. FSM demo transitions.',
                'paid_at' => $s['paid'] ? now()->modify($s['paid']) : null,
                'shipped_at' => $s['shipped'] ? now()->modify($s['shipped']) : null,
                'delivered_at' => $s['delivered'] ? now()->modify($s['delivered']) : null,
                'cancelled_at' => $s['cancelled'] ? now()->modify($s['cancelled']) : null,
            ]);
            foreach ($orderItems as $oi) {
                $order->items()->create($oi);
            }
        }
    }
}
