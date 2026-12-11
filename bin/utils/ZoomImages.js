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

                imageData.push({
                    src: getImageSource(image),
                    zoomSrc: getAttribute(image, "data-src") ? null : getAttribute(image, "data-zoom-src"),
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
