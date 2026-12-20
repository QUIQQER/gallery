<?php

declare(strict_types=1);

namespace QUITests\Gallery;

use DOMDocument;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use QUI\Gallery\EventHandler;
use QUI\Projects\Manager;
use QUI\Projects\Media;
use QUI\Projects\Media\Image;
use QUI\Projects\Project;
use QUI\Template;

class EventHandlerTest extends TestCase
{
    public static function zoomDescriptions(): iterable
    {
        yield 'formatted description' => [
            '<p>Grüße &amp; <strong>Meer</strong> &quot;Ost&quot;</p>',
            '',
            'Grüße & Meer "Ost"'
        ];
        yield 'encoded text' => ['&lt;b&gt;Text&lt;/b&gt;', '', '<b>Text</b>'];
        yield 'empty description' => ['<p> </p>', '', null];
        yield 'custom description' => ['Medium', ' data-zoom-description="Eigener Text"', 'Eigener Text'];
        yield 'explicitly hidden' => ['Medium', ' data-zoom-description=""', ''];
    }

    #[DataProvider('zoomDescriptions')]
    public function testAutomaticZoomDescription(string $short, string $attribute, ?string $expected): void
    {
        $image = $this->createMock(Image::class);
        $image->method('isActive')->willReturn(true);
        $image->method('hasViewPermissionSet')->willReturn(false);
        $image->method('hasPermission')->willReturn(true);
        $image->method('getResizeSize')->willReturn(['width' => 800, 'height' => 600]);
        $image->method('getSizeCacheUrl')->willReturn(URL_DIR . 'media/cache/gallery_zoom/photo__800x600.jpg');
        $image->expects($attribute === '' ? self::once() : self::never())->method('getShort')->willReturn($short);

        $html = $this->renderZoom($image, $attribute);
        $document = new DOMDocument();
        $document->loadHTML('<?xml encoding="utf-8" ?>' . $html, LIBXML_NONET | LIBXML_NOERROR);
        $img = $document->getElementsByTagName('img')->item(0);
        self::assertNotNull($img);
        self::assertSame(URL_DIR . 'media/cache/gallery_zoom/photo__800x600.jpg', $img->getAttribute('data-zoom-src'));
        self::assertSame($expected, $img->attributes->getNamedItem('data-zoom-description')?->nodeValue);
        self::assertSame($expected === null ? 0 : 1, substr_count($html, 'data-zoom-description='));
    }

    public function testProtectedImageDoesNotExposeZoomMetadata(): void
    {
        $image = $this->createMock(Image::class);
        $image->method('isActive')->willReturn(true);
        $image->method('hasViewPermissionSet')->willReturn(true);
        $image->expects(self::never())->method('getShort');

        $html = $this->renderZoom($image, '');
        self::assertStringNotContainsString('data-zoom-description=', $html);
        self::assertStringNotContainsString('data-zoom-src=', $html);
    }

    private function renderZoom(Image $image, string $attribute): string
    {
        $media = $this->createMock(Media::class);
        $media->expects(self::once())->method('getChildByPath')->with('photo.jpg')->willReturn($image);
        $project = $this->createMock(Project::class);
        $project->method('getMedia')->willReturn($media);
        $projects = Manager::$projects;
        Manager::$projects['gallery_zoom']['_standard'] = $project;

        try {
            $src = URL_DIR . 'media/cache/gallery_zoom/photo__200x150.jpg';
            $html = '<picture><img data-zoom="1" src="' . $src . '"' . $attribute . '></picture>';
            EventHandler::onMediaCreateImageHtml($html);
            return $html;
        } finally {
            Manager::$projects = $projects;
        }
    }

    public function testLeavesPicturesWithoutAutomaticZoomUnchanged(): void
    {
        foreach (
            [
            'src="/media/cache/test/preview.jpg"',
            'data-zoom="0" src="/media/cache/test/preview.jpg"',
            'data-zoom="1" src="/media/cache/test/preview.jpg" data-src="/custom/large.jpg"',
            'data-zoom="1" src="/media/cache/test/preview.jpg" data-zoom-src="/custom/large.jpg"',
            'data-zoom="1" src="/image.php?id=4&amp;project=test"',
            'data-zoom="1" src="https://example.org/media/cache/test/preview.jpg"'
            ] as $attributes
        ) {
            $original = '<picture><img ' . $attributes . '></picture>';
            $html = $original;
            EventHandler::onMediaCreateImageHtml($html);
            self::assertSame($original, $html);
        }
    }

    public function testAddsGalleryZoomScriptToTemplateHeader(): void
    {
        $Template = $this->createMock(Template::class);
        $Template->expects(self::once())
            ->method('extendHeaderWithJavaScriptFile')
            ->with(URL_OPT_DIR . 'quiqqer/gallery/bin/zoom.js');

        EventHandler::onTemplateGetHeader($Template);
    }
}
