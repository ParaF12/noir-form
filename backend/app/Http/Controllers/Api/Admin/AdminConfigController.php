<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\SiteConfig;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class AdminConfigController extends Controller
{
    public function index(): JsonResponse
    {
        $data = [
            'free_shipping_threshold_baht' => (int) SiteConfig::get('free_shipping_threshold_baht', 5250),
            'flat_shipping_cost_baht' => (int) SiteConfig::get('flat_shipping_cost_baht', 525),
            'store_name' => (string) SiteConfig::get('store_name', 'OnDeck Global'),
            'store_email' => (string) SiteConfig::get('store_email', 'hello@ondeck.test'),
            'store_phone' => (string) SiteConfig::get('store_phone', '+66 2 123 4567'),
            'bank_transfer_details' => (object) SiteConfig::get('bank_transfer_details', [
                'bank' => 'Bangkok Bank',
                'account_no' => '123-4-56789-0',
                'account_holder' => 'OnDeck Global Co., Ltd.',
                'branch' => 'Siam Square',
                'promptpay_id' => '081-234-5678',
            ]),
            'store_address' => (string) SiteConfig::get('store_address', ''),
            'tax_id' => (string) SiteConfig::get('tax_id', ''),
            'season_hero_image' => (string) (SiteConfig::get('season_hero_image', '') ?? ''),
        ];

        return response()->json([
            'data' => $data,
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'free_shipping_threshold_baht' => ['required', 'integer', 'min:0', 'max:999999'],
            'flat_shipping_cost_baht' => ['required', 'integer', 'min:0', 'max:99999'],
            'store_name' => ['required', 'string', 'min:2', 'max:100'],
            'store_email' => ['required', 'email', 'min:2', 'max:255'],
            'store_phone' => ['required', 'string', 'min:4', 'max:30'],
            'bank_transfer_details' => ['required', 'array'],
            'bank_transfer_details.bank' => ['required', 'string'],
            'bank_transfer_details.account_no' => ['required', 'string'],
            'bank_transfer_details.account_holder' => ['required', 'string'],
            'store_address' => ['nullable', 'string', 'max:500'],
            'tax_id' => ['nullable', 'string', 'max:50'],
            'season_hero_image' => ['nullable', 'string', 'max:500'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $validated = $validator->validated();

        SiteConfig::set('free_shipping_threshold_baht', (int) $validated['free_shipping_threshold_baht']);
        SiteConfig::set('flat_shipping_cost_baht', (int) $validated['flat_shipping_cost_baht']);
        SiteConfig::set('store_name', (string) $validated['store_name']);
        SiteConfig::set('store_email', (string) $validated['store_email']);
        SiteConfig::set('store_phone', (string) $validated['store_phone']);
        SiteConfig::set('bank_transfer_details', (array) $validated['bank_transfer_details']);
        SiteConfig::set('store_address', isset($validated['store_address']) ? (string) $validated['store_address'] : '');
        SiteConfig::set('tax_id', isset($validated['tax_id']) ? (string) $validated['tax_id'] : '');
        SiteConfig::set('season_hero_image', isset($validated['season_hero_image']) ? (string) $validated['season_hero_image'] : '');

        $data = [
            'free_shipping_threshold_baht' => (int) SiteConfig::get('free_shipping_threshold_baht'),
            'flat_shipping_cost_baht' => (int) SiteConfig::get('flat_shipping_cost_baht'),
            'store_name' => (string) SiteConfig::get('store_name'),
            'store_email' => (string) SiteConfig::get('store_email'),
            'store_phone' => (string) SiteConfig::get('store_phone'),
            'bank_transfer_details' => (object) SiteConfig::get('bank_transfer_details'),
            'store_address' => (string) SiteConfig::get('store_address', ''),
            'tax_id' => (string) SiteConfig::get('tax_id', ''),
            'season_hero_image' => (string) (SiteConfig::get('season_hero_image', '') ?? ''),
        ];

        return response()->json([
            'data' => $data,
        ]);
    }

    public function uploadSeasonHero(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'hero_file' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        /** @var \Illuminate\Http\UploadedFile $file */
        $file = $validator->validated()['hero_file'];
        $relativeDir = 'seasons';
        $timestamp = time();
        $filename = 'season-hero-' . $timestamp . '.' . $file->getClientOriginalExtension();
        $file->storeAs($relativeDir, $filename, 'public');
        $relativePath = '/storage/' . $relativeDir . '/' . $filename;

        // Optional: delete previous hero image from disk if it lives in seasons dir
        $prev = (string) (SiteConfig::get('season_hero_image', '') ?? '');
        if ($prev && str_starts_with($prev, '/storage/seasons/') && $prev !== $relativePath) {
            $rel = ltrim($prev, '/storage/');
            if (Storage::disk('public')->exists($rel)) {
                Storage::disk('public')->delete($rel);
            }
        }

        SiteConfig::set('season_hero_image', $relativePath);

        return response()->json([
            'data' => [
                'season_hero_image' => $relativePath,
                'url' => asset($relativePath),
            ],
        ], 201);
    }
}
