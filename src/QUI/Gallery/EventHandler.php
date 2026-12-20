<?php

/**
 * This file contains QUI\Gallery\EventHandler
 */

namespace QUI\Gallery;

use DOMDocument;
use QUI;
use QUI\Projects\Media\Image;
use QUI\Projects\Media\Utils;
use QUI\Template;

/**
 * Class EventHandler
 */
class EventHandler
{
    public static function onMediaCreateImageHtml(string &$html): void
    {
        if (!str_contains($html, 'data-zoom=')) {
            return;
        }

        $document = new DOMDocument();
        $document->loadHTML('<?xml encoding="utf-8" ?>' . $html, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        $picture = $document->getElementsByTagName('picture')->item(0);
        $img = $picture?->getElementsByTagName('img')->item(0);

        if (
            !$picture || !$img || $img->getAttribute('data-zoom') !== '1'
            || $img->getAttribute('data-src') !== '' || $img->hasAttribute('data-zoom-src')
        ) {
            return;
        }

        $src = $img->getAttribute('src');
        $cachePrefix = URL_DIR . 'media/cache/';

        if (!str_starts_with($src, $cachePrefix)) {
            return;
        }

        try {
            $image = Utils::getElement(rawurldecode($src));

            if (
                !$image instanceof Image || !$image->isActive() || $image->hasViewPermissionSet()
                || !$image->hasPermission('quiqqer.projects.media.view', QUI::getUsers()->getNobody())
            ) {
                return;
            }

            $size = $image->getResizeSize();
            $zoomSrc = $image->getSizeCacheUrl($size['width'], $size['height']);
        } catch (QUI\Exception) {
            return;
        }

        if (!str_starts_with($zoomSrc, $cachePrefix) || substr_count($html, '<img ') !== 1) {
            return;
        }

        $attributes = 'data-zoom-src="' . htmlspecialchars($zoomSrc, ENT_QUOTES) . '"';

        // An explicitly empty attribute hides the media description.
        if (!$img->hasAttribute('data-zoom-description')) {
            $description = strip_tags($image->getShort());
            $description = trim(html_entity_decode($description, ENT_QUOTES | ENT_HTML5, 'UTF-8'));

            if ($description !== '') {
                $escaped = htmlspecialchars($description, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
                $attributes .= ' data-zoom-description="' . $escaped . '"';
            }
        }

        // Preserve the picture markup and sources supplied by other media listeners.
        $html = str_replace('<img ', '<img ' . $attributes . ' ', $html);
    }

    /**
     * @param Template $Template
     */
    public static function onTemplateGetHeader(Template $Template): void
    {
        $Template->extendHeaderWithJavaScriptFile(URL_OPT_DIR . 'quiqqer/gallery/bin/zoom.js');
    }
}
