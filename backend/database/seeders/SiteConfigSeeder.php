<?php declare(strict_types=1);

namespace Database\Seeders;

use App\Models\SiteConfig;
use Illuminate\Database\Seeder;

class SiteConfigSeeder extends Seeder
{
    public function run(): void
    {
        $items = [
            'free_shipping_threshold_baht' => 5250,
            'flat_shipping_cost_baht' => 525,
            'store_name' => 'OnDeck Global',
            'store_email' => 'hello@ondeck.test',
            'store_phone' => '+66 2 123 4567',
            'bank_transfer_details' => [
                'bank' => 'Bangkok Bank',
                'account_no' => '123-4-56789-0',
                'account_holder' => 'OnDeck Global Co., Ltd.',
                'branch' => 'Siam Square',
                'promptpay_id' => '081-234-5678',
            ],
        ];

        foreach ($items as $key => $value) {
            SiteConfig::set($key, $value);
        }
    }
}
