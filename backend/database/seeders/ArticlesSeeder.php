<?php declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Article;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ArticlesSeeder extends Seeder
{
    public function run(): void
    {
        DB::statement('PRAGMA foreign_keys = OFF');
        Article::query()->delete();
        DB::statement('PRAGMA foreign_keys = ON');

        $img = fn ($prompt, $size = 'portrait_4_3') => '/storage/catalog/'.md5($prompt.$size).'.jpg';
        $p1 = $img('Black and white fashion editorial, model in a relaxed linen shirt, natural light, portrait');
        $p2 = $img('Monochrome street style portrait, person in minimal black outfit, urban background');
        $p3 = $img('Black and white fashion detail, wool and silk fabric texture, studio lighting');
        $p4 = $img('Monochrome fashion editorial, model in tailored essentials, minimalist backdrop');
        $sg1 = $img('Black and white fashion editorial, model in oversized monochrome coat, cinematic composition', 'landscape_16_9');
        $sg2 = $img('Monochrome portrait, model in minimal knitwear, soft studio lighting');
        $sg3 = $img('Black and white fashion editorial, model in pleated wide trousers, full body, studio');
        $hero = $img('Black and white fashion editorial, atelier and runway, cinematic wide shot', 'landscape_16_9');
        $authorBase = fn ($avatar) => [
            'name' => 'Elena Vanevaar',
            'title' => 'Fashion Editor',
            'avatar' => $avatar,
            'bio' => 'Elena is a London-based fashion editor and creative consultant who has covered international fashion weeks for over a decade. Her work focuses on the intersection of heritage craftsmanship and sustainable innovation.',
            'linkText' => 'View All Articles',
        ];

        $rows = [
            [
                'id' => 1,
                'slug' => 'the-monochrome-renaissance',
                'title' => 'The Monochrome Renaissance | Autumn 2026 Collections',
                'category' => 'Editorial',
                'published_at' => Carbon::parse('Oct 12, 2026'),
                'featured' => true,
                'excerpt' => "Exploring the juxtaposition of rigid structure and fluid movement in this season's most anticipated runway debuts. How minimalist palettes are redefining maximalist silhouettes.",
                'cover_image' => $p1,
                'hero_image' => $hero,
                'author' => $authorBase($p2),
                'content' => [
                    ['type' => 'quote', 'text' => "\"This season, the runway wasn't just a display of garments; it was a manifesto on the power of limitation. By stripping away the noise of color, designers forced us to look at the architecture and of the clothing.\""],
                    ['type' => 'paragraph', 'text' => "The Autumn 2026 collections arrived with a quiet thunder that rattled the industry's collective expectations. In an era often dominated by the loud, fleeting trends of digital hyper-culture, the world's leading fashion houses—from the ash-gray ateliers of Antwerp to the storied salons of Paris—returned to a fundamental truth: black and white are not merely colors, but structures of thought."],
                    ['type' => 'heading', 'text' => 'The Architecture of Absence'],
                    ['type' => 'paragraph', 'text' => "The restrained silhouettes that defined gravity and traditional tailoring. The use of heavy wools juxtaposed against ethereal silk organza created a textile dialogue that didn't need a single hue to express its complexity. The absence of color highlights every seam, every dart, and every intentional imperfection."],
                    ['type' => 'figure', 'image' => $p3, 'caption' => 'FIG 1.2: STRUCTURAL INTEGRITY IN MODERN TAILORING.'],
                    ['type' => 'paragraph', 'text' => 'Designers like Matthieu Blazy and Daniel Roseberry demonstrated that luxury can be loud without screaming. The tactile richness of the fabrics—sanded leathers that catch the light and hand-knitted textures that create deep, shadowed valleys—proves that monochrome is the ultimate playground for the true artisan.'],
                ],
            ],
            [
                'id' => 2,
                'slug' => 'quiet-luxury-timeless-craftsmanship',
                'title' => 'Quiet Luxury: The Shift Towards Timeless Craftsmanship',
                'category' => 'Trends',
                'published_at' => Carbon::parse('Oct 08, 2026'),
                'featured' => false,
                'excerpt' => 'Beyond the logos, the industry is pivoting back to heritage fabrics and artisanal tailoring. Discover why less is truly more this winter.',
                'cover_image' => $p2,
                'hero_image' => $p3,
                'author' => $authorBase($p1),
                'content' => [
                    ['type' => 'paragraph', 'text' => 'Our new collection explores the space between structure and softness. Proportions are played with, yet restraint is maintained throughout.'],
                ],
            ],
            [
                'id' => 3,
                'slug' => 'paris-fashion-week-behind-the-velvet-rope',
                'title' => 'Paris Fashion Week: Behind the Velvet Rope',
                'category' => 'Showcase',
                'published_at' => Carbon::parse('Sep 28, 2026'),
                'featured' => false,
                'excerpt' => "A cinematic look at the preparation, the pressure, and the pure artistry of the world's most prestigious fashion houses.",
                'cover_image' => $sg1,
                'hero_image' => $sg2,
                'author' => $authorBase($p3),
                'content' => [
                    ['type' => 'paragraph', 'text' => 'A working wardrobe built around twenty key pieces. The essential guide to dressing well every day without excess.'],
                ],
            ],
            [
                'id' => 4,
                'slug' => 'silk-renaissance-streetwear',
                'title' => 'The Silk Renaissance: Modern Fluidity in Streetwear',
                'category' => 'Street Style',
                'published_at' => Carbon::parse('Sep 22, 2026'),
                'featured' => false,
                'excerpt' => 'High-fashion silhouettes meet urban utility. How oversized silk pieces are dominating the street-style landscape this season.',
                'cover_image' => $p3,
                'hero_image' => $sg1,
                'author' => $authorBase($p4),
                'content' => [
                    ['type' => 'paragraph', 'text' => 'An exploration of the two colors that will never go out of style. How to build a complete wardrobe using nothing but monochrome.'],
                ],
            ],
            [
                'id' => 5,
                'slug' => 'sustainable-luxury-new-frontier',
                'title' => 'Sustainable Luxury: A New Frontier for Design',
                'category' => 'Profile',
                'published_at' => Carbon::parse('Sep 15, 2026'),
                'featured' => false,
                'excerpt' => 'We sit down with three emerging designers who are proving that ethical production and high-end luxury are no longer mutually exclusive.',
                'cover_image' => $sg2,
                'hero_image' => $sg3,
                'author' => $authorBase($p1),
                'content' => [
                    ['type' => 'paragraph', 'text' => 'Mastering the art of layering for transitional weather. Combining fabrics, weights, and silhouettes to create depth without bulk.'],
                ],
            ],
            [
                'id' => 6,
                'slug' => 'materials-that-matter',
                'title' => 'Materials That Matter: The Fabric of a Lifetime',
                'category' => 'Craft',
                'published_at' => Carbon::parse('Aug 28, 2026'),
                'featured' => false,
                'excerpt' => 'Why we choose virgin wool, long-staple cotton, and vegetable-tanned leather. A deep dive into the materials behind every piece.',
                'cover_image' => $p4,
                'hero_image' => $sg2,
                'author' => $authorBase($sg3),
                'content' => [
                    ['type' => 'paragraph', 'text' => 'Why we choose virgin wool, long-staple cotton, and vegetable-tanned leather. A deep dive into the materials behind every piece.'],
                ],
            ],
        ];

        foreach ($rows as $row) {
            Article::query()->create($row);
        }
    }
}
