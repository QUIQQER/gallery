/**
 * Image Popup
 * Shows a image popup and the user can navigate through a list of images
 */
define('package/quiqqer/gallery/bin/controls/Popup', [

    'qui/QUI',
    'qui/controls/windows/Popup',
    'qui/utils/Math',
    'Locale',
    URL_OPT_DIR + 'bin/quiqqer-asset/hammerjs/hammerjs/hammer.min.js',

    'text!package/quiqqer/gallery/bin/controls/Popup.html',
    'css!package/quiqqer/gallery/bin/controls/Popup.css'

], function (QUI, QUIWin, QUIMath, QUILocale, Hammer, template) {
    "use strict";

    return new Class({

        Extends: QUIWin,
        Type: 'package/quiqqer/gallery/bin/controls/Grid',

        Binds: [
            '$onOpen',
            '$onClose',
            '$keyup',
            '$onPopState',

            'showNextImage',
            'showPrevImage',
            '$__resize'
        ],

        options: {
            images: [],
            zIndex: 1000,
            current: false,
            buttons: false,
            titleCloseButton: false,
            touch: true
        },

        initialize: function (options) {
            this.parent(options);

            // defaults
            this.setAttributes({
                closeButton: false,
                maxHeight: 480,
                maxWidth: 640
            });

            this.$isOpen = false;
            this.__$current = this.getAttribute('current');
            this.$__mobile = (QUI.getWindowSize().x < 767);

            this.$Stats = null;
            this.$Image = null;

            this.$Prev = null;
            this.$Next = null;

            this.$ButtonCnr = null;
            this.$ButtonText = null;
            this.$ButtonPrev = null;
            this.$ButtonNext = null;

            this.parent(options);

            this.addEvents({
                onOpen: this.$onOpen,
                onCloseBegin: () => {
                    // Ignore pending image loads and input during the closing animation.
                    this.__$current = false;
                    this.$Elm.inert = true;
                    this.$Touch?.destroy();
                    window.removeEventListener('keyup', this.$keyup);
                    window.removeEventListener('popstate', this.$onPopState);
                },
                onClose: this.$onClose,
                onResize: this.$__resize
            });
        },

        create: function () {
            const dialog = this.parent();
            dialog.classList.add('qui-gallery-popup');

            if (!this.getAttribute('title')) {
                dialog.setAttribute('aria-label', QUILocale.get('quiqqer/gallery', 'popup.name'));
            }

            return dialog;
        },

        /**
         * Resize event
         */
        $__resize: function () {
            if (!this.$ButtonCnr) {
                return;
            }

            if (!this.getElm()) {
                return;
            }

            const oldMobileStatus = this.$__mobile;
            this.$__mobile = (QUI.getWindowSize().x < 767);

            if (!this.$opened) {
                return;
            }

            const size = this.getElm().getSize();
            const textSize = this.$ButtonCnr.getSize();

            const height = size.y - textSize.y;

            if (this.$Next && this.$Prev) {
                this.$Next.setStyle('height', height);
                this.$Prev.setStyle('height', height);
            }

            if (oldMobileStatus === this.$__mobile) {
                return;
            }

            // redraw so we close and open new
            this.close().then(() => {
                this.open();
            });
        },

        /**
         * event : on open
         */
        $onOpen: function () {
            const Content = this.getContent();
            const Elm = this.getElm();
            const images = this.getAttribute('images');

            this.$Buttons.remove();

            this.$__mobile = (QUI.getWindowSize().x < 767);

            this.$ButtonCnr = document.createElement('div');
            this.$ButtonCnr.className = 'qui-gallery-popup-image-buttons';
            this.$ButtonCnr.innerHTML = template;
            this.getElm().appendChild(this.$ButtonCnr);

            this.$ButtonText = this.$ButtonCnr.querySelector('[data-name="caption"]');
            this.$ButtonPrev = this.$ButtonCnr.querySelector('[data-name="previous"]');
            this.$ButtonNext = this.$ButtonCnr.querySelector('[data-name="next"]');
            this.$Stats = this.$ButtonCnr.querySelector('[data-name="position"]');

            const multiple = images.length > 1;

            if (multiple) {
                // Keep the permanent controls in the tab order, not the duplicate overlay arrows.
                const bindArrow = (button, overlayClass, action) => {
                    button.setAttribute('aria-label', QUILocale.get('quiqqer/gallery', 'popup.' + button.dataset.name));
                    button.addEventListener('click', action);

                    const overlay = button.cloneNode(true);
                    overlay.className = overlayClass;
                    overlay.tabIndex = -1;
                    overlay.addEventListener('click', action);
                    Elm.append(overlay);
                    return overlay;
                };

                this.$Prev = bindArrow(this.$ButtonPrev, 'qui-gallery-popup-imagePrev', this.showPrevImage);
                this.$Next = bindArrow(this.$ButtonNext, 'qui-gallery-popup-imageNext', this.showNextImage);
            } else {
                this.$ButtonPrev.remove();
                this.$ButtonNext.remove();
                this.$ButtonText.setStyle('width', 'calc(100% - 100px)');
            }

            const Close = document.createElement('button');
            Close.type = 'button';
            Close.className = 'qui-gallery-popup-close';
            Close.setAttribute('aria-label', QUILocale.get('quiqqer/core', 'close'));
            Close.innerHTML = '<span class="fa fa-close" aria-hidden="true"></span>';
            Close.addEventListener('click', () => this.close());
            Elm.append(Close);
            Close.focus({preventScroll: true});

            Content.setStyles({
                height: null,
                overflow: 'hidden',
                outline: 'none',
                padding: 0,
                textAlign: 'center'
            });

            if (!this.$__mobile) {
                Content.setStyles({
                    'align-items': 'center',
                    display: 'flex',
                    'justify-content': 'center'
                });
            }

            this.Background.setAttribute('styles', {
                zIndex: this.getAttribute('zIndex')
            });

            this.Background.show();

            this.getElm().setStyles({
                zIndex: this.getAttribute('zIndex') + 1
            });

            this.$isOpen = true;

            // touch events
            if (multiple && this.getAttribute('touch')) {
                this.$Touch = new Hammer(this.$Content);

                this.$Touch.on('swipe', (ev) => {
                    if (ev.offsetDirection === 4) {
                        this.showPrevImage();
                        return;
                    }

                    if (ev.offsetDirection === 2) {
                        this.showNextImage();
                    }
                });
            }

            if (this.$__mobile) {
                this.$Content.setStyle('padding', '60px 0');

                this.getElm().appendChild(this.$ButtonText);

                this.$ButtonText.setStyles({
                    position: 'absolute',
                    top: 0,
                    width: 'calc(100% - 40px)'
                });

                if (multiple) {
                    this.$ButtonPrev.after(this.$Stats);
                }

                this.$Stats.style.width = multiple ? 'calc(100% - 200px)' : '100%';
            }

            // bind keys
            window.addEventListener('keyup', this.$keyup);
            window.addEventListener('popstate', this.$onPopState);

            if (this.__$current === false) {
                this.showFirstImage();
            } else {
                this.showImage(this.__$current);
            }
        },

        /**
         * event : on close
         */
        $onClose: function () {
            this.$isOpen = false;
            this.$Image = null;
            this.$Touch = null;
            this.$ButtonCnr = null;
            this.$ButtonText = null;
            this.$ButtonPrev = null;
            this.$ButtonNext = null;
            this.$Stats = null;
            this.$Prev = null;
            this.$Next = null;
        },

        /**
         * Show a specific image
         *
         * @param {String|number} sourceOrIndex - Image URL or position in the gallery
         */
        showImage: function (sourceOrIndex) {
            this.__$current = sourceOrIndex;

            if (this.$isOpen === false) {
                this.open();
                return;
            }

            if (this.$Image) {
                const previousImage = this.$Image;
                moofx(previousImage).animate({
                    opacity: 0
                }, {
                    duration: 200,
                    callback: () => {
                        if (this.$Image !== previousImage || this.__$current !== sourceOrIndex) {
                            return;
                        }

                        (previousImage.closest('picture') || previousImage).remove();
                        this.$Image = null;
                        this.showImage(sourceOrIndex);
                    }
                });

                return;
            }

            this.Loader.show();

            const imageData = this.$getImageData(sourceOrIndex);

            const title = imageData.title;
            const short = imageData.short;
            const childIndex = Math.max(0, imageData.index) + 1;
            const childLength = this.getAttribute('images').length;

            const originalSource = imageData.src;
            let src = originalSource;

            if (imageData.zoomSrc) {
                src = imageData.zoomSrc;
            } else if (src.indexOf('__') === -1) {
                const srcParts = src.split('.');
                const ending = srcParts.pop();
                const maxWidth = Math.round(QUI.getWindowSize().x);

                // prevent heavy image size loading
                src = srcParts.join('.') + '__' + maxWidth + '.' + ending;
            }

            const image = document.createElement('img');
            image.className = 'qui-gallery-popup-image-preview';
            image.alt = imageData.alt || '';
            image.draggable = false; // Let Hammer handle swipes starting on the image.
            image.dataset.src = originalSource;
            image.style.opacity = 0;
            this.$Image = image;
            this.$currentImageIndex = imageData.index;
            this.$ButtonText.innerHTML =
                '<div class="qui-gallery-popup-image-preview-header">' +
                title +
                '</div>' +
                '<div class="qui-gallery-popup-image-preview-text default-content">' +
                short +
                '</div>';
            this.$Stats.textContent = QUILocale.get('quiqqer/gallery', 'popup.position', {
                number: childIndex,
                total: childLength
            });

            image.addEventListener('load', () => {
                if (this.$Image !== image || this.__$current !== sourceOrIndex) {
                    return;
                }

                let pc;

                let height = image.naturalHeight;
                let width = image.naturalWidth;
                const docSize = QUI.getWindowSize();

                let docWidth = docSize.x - 100;
                let docHeight = docSize.y - 100;

                // mobile
                if (this.$__mobile) {
                    docWidth = docSize.x;
                    docHeight = docSize.y;
                }

                // set width ?
                if (width > docWidth) {
                    pc = QUIMath.percent(docWidth, width);

                    width = docWidth;
                    height = (height * (pc / 100)).round();
                }

                // set height ?
                if (height > docHeight) {
                    pc = QUIMath.percent(docHeight, height);

                    height = docHeight;
                    width = (width * (pc / 100)).round();
                }

                if (this.$__mobile) {
                    this.setAttribute('maxWidth', docWidth);
                    this.setAttribute('maxHeight', docHeight);
                } else {
                    // resize win
                    this.setAttribute('maxWidth', width);
                    this.setAttribute('maxHeight', height);

                    if (width < 400) {
                        this.setAttribute('maxWidth', 400);
                    }

                    if (height < 400) {
                        this.setAttribute('maxHeight', 400);
                    }
                }

                // get dimensions
                const Temp = this.$ButtonText.cloneNode(true);
                this.$ButtonText.parentNode.appendChild(Temp);

                Temp.setStyles({
                    height: 0,
                    visibility: 'hidden',
                    width: width
                });

                const dimensions = Temp.getScrollSize();
                let newHeight = dimensions.y + 10;

                Temp.remove();

                if (newHeight < 50) {
                    newHeight = 50;
                }


                if (this.$__mobile === false) {
                    moofx(this.$ButtonCnr).animate({
                        height: newHeight
                    });
                }

                this.resize(false, () => {
                    if (this.$Image !== image || this.__$current !== sourceOrIndex) {
                        return;
                    }

                    this.getContent().setStyles({
                        height: '100%',
                        overflow: 'hidden'
                    });

                    const cs = this.getContent().getComputedSize();

                    if (this.$__mobile) {
                        let imageTop = (docHeight - height - cs['padding-top'] - cs['padding-bottom']) / 2;

                        if (imageTop < 0) {
                            imageTop = 0;
                        }

                        this.$Image.setStyles({
                            height: height,
                            position: 'relative',
                            top: imageTop,
                            width: width
                        });
                    }

                    moofx(this.$Image).animate({
                        opacity: 1
                    });

                    this.__$current = false;
                    this.Loader.hide();
                });
            }, {once: true});

            const content = this.getContent();
            let webpSource;
            if (imageData.webp) {
                const picture = document.createElement('picture');
                picture.style.display = 'contents';
                webpSource = document.createElement('source');
                webpSource.type = 'image/webp';
                webpSource.srcset = imageData.webp.src;
                webpSource.media = imageData.webp.media;
                picture.append(webpSource, image);
                content.replaceChildren(picture);
            } else {
                content.replaceChildren(image);
            }

            image.addEventListener('error', () => {
                if (this.$Image !== image || this.__$current !== sourceOrIndex) {
                    return;
                }

                if (webpSource && image.currentSrc !== image.src) {
                    webpSource.remove();
                    webpSource = null;
                    return;
                }

                const message = document.createElement('p');
                message.className = 'content-message-error qui-gallery-popup-image-error';
                message.setAttribute('role', 'status');
                message.textContent = QUILocale.get('quiqqer/gallery', 'popup.imageLoadError');
                content.replaceChildren(message);
                this.$Image = message;
                this.__$current = false;
                this.Loader.hide();
            });
            image.src = src;
        },

        /**
         * Shows the next image
         */
        showNextImage: function () {
            if (!this.$Image) {
                this.showFirstImage();
                return;
            }

            const nextIndex = this.$currentImageIndex + 1;
            if (nextIndex < this.getAttribute('images').length) {
                this.showImage(nextIndex);
                return;
            }

            this.showFirstImage();
        },

        /**
         * Shows the previous image
         */
        showPrevImage: function () {
            if (!this.$Image) {
                this.showLastImage();
                return;
            }

            if (this.$currentImageIndex > 0) {
                this.showImage(this.$currentImageIndex - 1);
                return;
            }

            this.showLastImage();
        },

        /**
         * Show the first image
         */
        showFirstImage: function () {
            const images = this.getAttribute('images');

            if (Array.isArray(images) && images.length) {
                this.showImage(0);
            }
        },

        /**
         * Show the last image
         */
        showLastImage: function () {
            const images = this.getAttribute('images');

            if (Array.isArray(images) && images.length) {
                this.showImage(images.length - 1);
            }
        },

        /**
         * return the image data entry
         *
         * @param {String|number} sourceOrIndex - Image URL or position in the gallery
         * @return {Object}
         */
        $getImageData: function (sourceOrIndex) {
            const images = this.getAttribute('images');
            if (typeof sourceOrIndex === 'number') {
                return { ...images[sourceOrIndex], index: sourceOrIndex };
            }

            const src = sourceOrIndex.startsWith(window.location.origin + '/')
                ? sourceOrIndex.slice(window.location.origin.length)
                : sourceOrIndex;
            const index = images.findIndex(image => image.src === sourceOrIndex || image.src === src);

            if (index >= 0) {
                return { ...images[index], index };
            }

            return { src: sourceOrIndex, title: '', short: '', index: -1 };
        },

        /**
         * key events
         *
         * @param {DOMEvent} event
         */
        $keyup: function (event) {
            if (event.key === 'esc' || event.key === 'Escape') {
                this.close();
                return;
            }

            if (this.getAttribute('images').length <= 1) {
                return;
            }

            if (event.key === 'left' || event.key === 'ArrowLeft') {
                this.showPrevImage();
                return;
            }

            if (event.key === 'right' || event.key === 'ArrowRight') {
                this.showNextImage();
            }
        },

        /**
         * on popup state
         */
        $onPopState: function () {
            this.close();
        }
    });
});
