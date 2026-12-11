/**
 * Search images to zoom.
 */
define('package/quiqqer/gallery/bin/utils/ZoomImages', function () {
    "use strict";

    const galleryEntries = new WeakMap();
    let galleryCounter = 0;

    const createGalleryId = () => {
        galleryCounter += 1;
        return `quiqqer-gallery-${Date.now()}-${galleryCounter}`;
    };

    const getAttribute = (element, attribute) => {
        if (!element) {
            return null;
        }

        if (typeof element.getAttribute === "function") {
            return element.getAttribute(attribute);
        }

        if (typeof element.get === "function") {
            return element.get(attribute);
        }

        return null;
    };

    const setAttribute = (element, attribute, value) => {
        if (typeof element.setAttribute === "function") {
            element.setAttribute(attribute, value);
            return;
        }

        if (typeof element.set === "function") {
            element.set(attribute, value);
        }
    };

    const getImageSource = (image) => {
        return getAttribute(image, "data-src") || getAttribute(image, "src") || "";
    };

    const parseImageUrl = value => {
        try {
            return new URL(value, document.baseURI);
        } catch {
            return null;
        }
    };

    // Preserve the reflection variant while comparing different sizes of the same image.
    const webpMediaPath = url => url.pathname.replace(
        /__\d+(?:x\d+)?(_reflection)?(?=\.webp$)/i,
        (_, reflection) => reflection ? "__reflection" : ""
    );

    const getZoomWebP = (image, zoomSrc) => {
        if (!zoomSrc || image.parentElement?.localName !== "picture") {
            return null;
        }

        const zoom = parseImageUrl(zoomSrc);
        if (!zoom || !/\.(?:jpe?g|png)$/i.test(zoom.pathname)) {
            return null;
        }

        zoom.pathname = zoom.pathname.replace(/\.(?:jpe?g|png)$/i, ".webp");
        const zoomPath = webpMediaPath(zoom);
        const media = [];
        for (const source of image.parentElement.querySelectorAll(':scope > source[type="image/webp"]')) {
            const matches = source.srcset.split(",").some(candidate => {
                const url = parseImageUrl(candidate.trim().split(/\s+/)[0]);
                return url && url.origin === zoom.origin && webpMediaPath(url) === zoomPath;
            });

            if (matches) {
                if (!source.media) {
                    return {src: zoom.href, media: ""};
                }
                media.push(source.media);
            }
        }

        return media.length ? {src: zoom.href, media: media.join(", ")} : null;
    };

    // The popup expects HTML, while zoom attributes contain plain text.
    const getCaptionHtml = (image, attribute) => {
        const caption = document.createElement("span");
        caption.textContent = getAttribute(image, attribute) || "";
        return caption.innerHTML;
    };

    const getZoomImages = (parent) => {
        if (!parent) {
            return [];
        }

        if (typeof parent.querySelectorAll === "function") {
            return Array.from(parent.querySelectorAll('[data-zoom="1"]'));
        }

        if (typeof parent.getElements === "function") {
            return Array.from(parent.getElements('[data-zoom="1"]'));
        }

        return [];
    };

    const stopEvent = (event) => {
        if (typeof event.preventDefault === "function") {
            event.preventDefault();
        }

        if (typeof event.stopPropagation === "function") {
            event.stopPropagation();
        }

        if (typeof event.stop === "function") {
            event.stop();
        }
    };

    const api = {
        /**
         * Parse the parent element and search images to zoom.
         *
         * @param {HTMLElement} parent
         */
        parseElement(parent) {
            const images = getZoomImages(parent).filter((image) => {
                return !getAttribute(image, "data-gallery-id");
            });

            if (!images.length) {
                return;
            }

            const galleryId = createGalleryId();
            const imageData = [];
            images.forEach((image, index) => {
                image.style.cursor = "pointer";
                setAttribute(image, "data-gallery-id", galleryId);
                galleryEntries.set(image, {images: imageData, current: index});

                image.addEventListener("click", (event) => {
                    stopEvent(event);
                    api.imageClick(image);
                });

                const zoomSrc = getAttribute(image, "data-src") ? null : getAttribute(image, "data-zoom-src");
                imageData.push({
                    src: getImageSource(image),
                    zoomSrc,
                    webp: getZoomWebP(image, zoomSrc),
                    alt: getAttribute(image, "alt") || "",
                    title: getCaptionHtml(image, "title"),
                    short: getCaptionHtml(image, "data-zoom-description")
                });
            });
        },

        /**
         * Execute an image click and open the zoom popup.
         *
         * @param {HTMLElement} image
         */
        imageClick(image) {
            const entry = galleryEntries.get(image);

            if (!entry) {
                return;
            }

            require([
                'package/quiqqer/gallery/bin/controls/Popup'
            ], function (ImagePopup) {
                new ImagePopup({
                    images: entry.images,
                    current: entry.current
                }).open();
            });
        }
    };

    return api;
});
