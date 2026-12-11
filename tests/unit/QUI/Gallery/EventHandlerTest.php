<?php

declare(strict_types=1);

namespace QUITests\Gallery;

use PHPUnit\Framework\TestCase;
use QUI\Gallery\EventHandler;
use QUI\Template;

class EventHandlerTest extends TestCase
{
    public function testLeavesPicturesWithoutAutomaticZoomUnchanged(): void
    {
        foreach (
            [
            'src="/media/cache/test/preview.jpg"',
            'data-zoom="0" src="/media/cache/test/preview.jpg"',
            'data-zoom="1" src="/media/cache/test/preview.jpg" data-src="/custom/large.jpg"',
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
