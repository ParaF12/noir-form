<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteConfig;
use Illuminate\Http\JsonResponse;

class ConfigController extends Controller
{
    public function constants(): JsonResponse
    {
        $pricing = [
            'free_shipping_threshold_baht' => SiteConfig::get('free_shipping_threshold_baht', 5250),
            'flat_shipping_cost_baht' => SiteConfig::get('flat_shipping_cost_baht', 525),
            'currency' => 'THB',
            'currency_symbol' => '฿',
        ];

        $productCategories = [
            ['id' => 'all', 'label' => 'All'],
            ['id' => 'new', 'label' => 'New'],
            ['id' => 'head-wear', 'label' => 'Head Wear'],
            ['id' => 'outerwear', 'label' => 'Outerwear'],
            ['id' => 'top-wear', 'label' => 'Top Wear'],
            ['id' => 'bottom-wear', 'label' => 'Bottom Wear'],
            ['id' => 'accessories', 'label' => 'Accessories'],
        ];

        $productSizes = ['R', 'M', 'L', 'XL'];

        $articleCategories = ['Editorial', 'Trends', 'Showcase', 'Street Style', 'Profile', 'Craft'];

        $availabilityFilters = [
            ['id' => 'new', 'label' => 'New'],
            ['id' => 'sale', 'label' => 'Sale'],
            ['id' => 'sold-out', 'label' => 'Sold Out'],
        ];

        $navLinks = $productCategories;

        $store = [
            'name' => SiteConfig::get('store_name', 'OnDeck Global'),
            'email' => SiteConfig::get('store_email', 'hello@ondeck.test'),
            'phone' => SiteConfig::get('store_phone', '+66 2 123 4567'),
            'bank_transfer_details' => SiteConfig::get('bank_transfer_details', [
                'bank' => 'Bangkok Bank',
                'account_no' => '123-4-56789-0',
                'account_holder' => 'OnDeck Global Co., Ltd.',
                'branch' => 'Siam Square',
                'promptpay_id' => '081-234-5678',
            ]),
        ];

        $season = [
            'hero_image' => SiteConfig::get('season_hero_image', null),
        ];

        return response()->json([
            'data' => [
                'pricing' => $pricing,
                'product_categories' => $productCategories,
                'product_sizes' => $productSizes,
                'article_categories' => $articleCategories,
                'availability_filters' => $availabilityFilters,
                'nav_links' => $navLinks,
                'store' => $store,
                'season' => $season,
            ],
        ]);
    }
}
