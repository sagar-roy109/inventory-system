<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use RuntimeException;

/**
 * Shrinks uploaded product photos so they stay light on the server:
 * one web-sized image (max 1200px) and one thumbnail (max 320px),
 * saved as WebP when the server supports it, otherwise JPEG.
 */
class ImageOptimizer
{
    public const DIR = 'uploads/products';

    public const MAX_SIDE = 1200;

    public const THUMB_SIDE = 320;

    public const NAME_PATTERN = '/^[a-f0-9]{32}\.(webp|jpg)$/';

    public static function thumbName(string $name): string
    {
        return preg_replace('/\.(webp|jpg)$/', '_t.$1', $name);
    }

    public function store(UploadedFile $file): array
    {
        if (! function_exists('imagecreatetruecolor')) {
            throw new RuntimeException('The PHP GD extension is not enabled on this server.');
        }

        @ini_set('memory_limit', '512M');

        $path = $file->getRealPath();
        $info = @getimagesize($path);

        if (! $info) {
            throw new RuntimeException('That file is not a readable image.');
        }

        $source = match ($info[2]) {
            IMAGETYPE_JPEG => @imagecreatefromjpeg($path),
            IMAGETYPE_PNG => @imagecreatefrompng($path),
            IMAGETYPE_GIF => @imagecreatefromgif($path),
            IMAGETYPE_WEBP => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($path) : false,
            default => false,
        };

        if (! $source) {
            throw new RuntimeException('Use a JPG, PNG, WebP or GIF image.');
        }

        if (! imageistruecolor($source)) {
            imagepalettetotruecolor($source);
        }

        $source = $this->fixOrientation($source, $path, $info[2]);

        $webp = function_exists('imagewebp');
        $name = bin2hex(random_bytes(16)).($webp ? '.webp' : '.jpg');
        $dir = public_path(self::DIR);

        if (! is_dir($dir) && ! @mkdir($dir, 0755, true) && ! is_dir($dir)) {
            throw new RuntimeException('The uploads folder could not be created.');
        }

        $this->save($source, $dir.'/'.$name, self::MAX_SIDE, $webp, 80);
        $this->save($source, $dir.'/'.self::thumbName($name), self::THUMB_SIDE, $webp, 72);
        imagedestroy($source);

        return [
            'name' => $name,
            'before' => (int) $file->getSize(),
            'after' => (int) filesize($dir.'/'.$name),
        ];
    }

    public static function delete(?string $name): void
    {
        if (! $name || ! preg_match(self::NAME_PATTERN, $name)) {
            return;
        }

        foreach ([$name, self::thumbName($name)] as $file) {
            $full = public_path(self::DIR.'/'.$file);
            if (is_file($full)) {
                @unlink($full);
            }
        }
    }

    public static function exists(string $name): bool
    {
        return (bool) preg_match(self::NAME_PATTERN, $name) && is_file(public_path(self::DIR.'/'.$name));
    }

    protected function save($source, string $target, int $maxSide, bool $webp, int $quality): void
    {
        $w = imagesx($source);
        $h = imagesy($source);
        $scale = min(1, $maxSide / max($w, $h));
        $nw = max(1, (int) round($w * $scale));
        $nh = max(1, (int) round($h * $scale));

        $canvas = imagecreatetruecolor($nw, $nh);

        if ($webp) {
            imagealphablending($canvas, false);
            imagesavealpha($canvas, true);
            imagefill($canvas, 0, 0, imagecolorallocatealpha($canvas, 255, 255, 255, 127));
        } else {
            imagefill($canvas, 0, 0, imagecolorallocate($canvas, 255, 255, 255));
        }

        imagecopyresampled($canvas, $source, 0, 0, 0, 0, $nw, $nh, $w, $h);

        $ok = $webp ? imagewebp($canvas, $target, $quality) : imagejpeg($canvas, $target, $quality + 4);
        imagedestroy($canvas);

        if (! $ok) {
            throw new RuntimeException('The image could not be saved. Check that public/uploads is writable.');
        }
    }

    protected function fixOrientation($image, string $path, int $type)
    {
        if ($type !== IMAGETYPE_JPEG || ! function_exists('exif_read_data')) {
            return $image;
        }

        $exif = @exif_read_data($path);
        $angle = match ((int) ($exif['Orientation'] ?? 1)) {
            3 => 180,
            6 => -90,
            8 => 90,
            default => 0,
        };

        if ($angle === 0) {
            return $image;
        }

        $rotated = imagerotate($image, $angle, 0);

        return $rotated ?: $image;
    }
}
