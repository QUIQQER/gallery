/**
 * Run as a browser snippet on a QUIQQER frontend page.
 * Exercises the Gallery popup and the base dialog's Tab boundary handling.
 */
(async function () {
    const Popup = await new Promise((resolve, reject) => {
        require(['package/quiqqer/gallery/bin/controls/Popup'], resolve, reject);
    });
    const opener = document.createElement('button');
    opener.type = 'button';
    opener.textContent = 'Open gallery';
    document.body.append(opener);

    function check(condition, message) {
        if (!condition) {
            throw new Error(message);
        }
    }

    async function waitFor(predicate, message) {
        const deadline = performance.now() + 3000;
        while (!predicate()) {
            check(performance.now() < deadline, message);
            await new Promise(resolve => requestAnimationFrame(resolve));
        }
    }

    const images = ['red', 'green', 'blue'].map(color => ({
        src: color,
        zoomSrc: 'data:image/svg+xml,' + encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">' +
            '<rect width="100" height="100" fill="' + color + '"/></svg>'
        ),
        alt: color,
        title: color,
        short: ''
    }));

    try {
        for (const count of [3, 1]) {
            opener.focus({preventScroll: true});
            const popup = new Popup({images: images.slice(0, count)});
            await popup.open();
            const dialog = popup.getElm();
            const buttons = Array.from(dialog.querySelectorAll('button'))
                .filter(button => button.getClientRects().length);
            const stops = buttons.filter(button => button.tabIndex >= 0);
            const close = document.activeElement;
            const loaded = color => Array.from(dialog.querySelectorAll('img'))
                .some(img => img.alt === color && img.naturalWidth);

            try {
                await waitFor(() => loaded('red'), 'Initial image did not load');
                check(close === stops.at(-1), 'Opening did not focus the close button');
                check(buttons.every(button => button.getAttribute('aria-label')?.trim()), 'Unnamed action');
                check(stops.length === (count === 3 ? 3 : 1), 'Incorrect number of keyboard actions');

                close.dispatchEvent(new KeyboardEvent('keydown', {key: 'Tab', bubbles: true, cancelable: true}));
                check(document.activeElement === stops[0], 'Tab did not wrap to the first action');

                if (count === 3) {
                    const previous = document.activeElement;
                    previous.click();
                    await waitFor(() => loaded('blue'), 'Previous did not wrap to the last image');
                    check(document.activeElement === previous, 'Focus lost during image change');
                    stops[1].click();
                    await waitFor(() => loaded('red'), 'Next did not wrap to the first image');
                } else {
                    check(buttons.length === 1, 'Single image still offers navigation');
                }

                close.click();
                await waitFor(() => !dialog.isConnected, 'Close did not dismiss the dialog');
                check(document.activeElement === opener, 'Focus did not return to the opener');
            } finally {
                if (dialog.isConnected) {
                    await popup.close();
                }
            }
        }
    } finally {
        opener.remove();
    }
})();
