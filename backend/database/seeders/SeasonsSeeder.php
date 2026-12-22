<?php declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Season;
use Illuminate\Database\Seeder;

class SeasonsSeeder extends Seeder
{
    public function run(): void
    {
        $img = fn ($prompt, $size = 'portrait_4_3') => '/storage/catalog/'.md5($prompt.$size).'.jpg';

        Season::query()->delete();

        $seasons = [
            [
                'label' => 'Autumn / Winter 2026',
                'slug' => 'autumn-winter-2026',
                'description' => 'A monochrome study in weight and drape — heavy wool, structured tailoring and layered knits.',
                'sort_order' => 1,
                'pieces' => [
                    ['title' => 'Structured Wool Coat', 'img' => $img('Editorial shot, model wearing long black wool coat walking in city street, cinematic black and white, urban fashion')],
                    ['title' => 'Oversized Denim Jacket', 'img' => $img('Editorial product shot, model wearing an oversized black denim jacket, front view, minimalist urban setting, black and white')],
                    ['title' => 'Heavyweight Cotton Tee', 'img' => $img('Editorial product shot, model wearing a white heavy cotton t-shirt, minimalist studio, black and white')],
                    ['title' => 'Wide Leg Tailored Trouser', 'img' => $img('Editorial product shot, model wearing wide leg black trousers, minimalist urban setting, black and white')],
                    ['title' => 'Ribbed Knit Sweater', 'img' => $img('Monochrome portrait, model in minimal knitwear, soft studio lighting')],
                    ['title' => 'Utility Overshirt', 'img' => $img('Editorial street style, person wearing black quilted overshirt, urban setting, natural lighting, black and white')],
                ],
            ],
            [
                'label' => 'Spring / Summer 2026',
                'slug' => 'spring-summer-2026',
                'description' => 'Lightweight essentials in crisp monochrome — breathable cotton, linen and relaxed silhouettes.',
                'sort_order' => 2,
                'pieces' => [
                    ['title' => 'Relaxed Linen Shirt', 'img' => $img('Black and white fashion editorial, model in a relaxed linen shirt, natural light, portrait')],
                    ['title' => 'Cropped Bomber Jacket', 'img' => $img('Black and white fashion editorial, model in a cropped bomber jacket, urban street, cinematic')],
                    ['title' => 'Pleated Wide Trouser', 'img' => $img('Black and white fashion editorial, model in pleated wide trousers, full body, studio')],
                    ['title' => 'Cotton Jersey Tee', 'img' => $img('Black and white fashion editorial, model in a cotton jersey tee, minimal backdrop')],
                    ['title' => 'Lightweight Field Jacket', 'img' => $img('Black and white fashion editorial, model in a lightweight field jacket, outdoor urban setting')],
                    ['title' => 'Canvas Minimal Tote', 'img' => $img('Black and white fashion product shot, minimalist canvas tote bag, studio lighting')],
                ],
            ],
        ];

        foreach ($seasons as $season) {
            Season::create($season + ['is_published' => true]);
        }
    }
}
