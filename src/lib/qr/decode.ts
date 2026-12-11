/**
 * Reading a QR code from a picture: the browser's own `BarcodeDetector` where it has one, jsQR
 * otherwise - loaded on the first read, so a page that never scans does not carry it. Text in,
 * nothing else: what the text means is the app's.
 */

interface Detector {
    detect(source: CanvasImageSource): Promise<{rawValue: string}[]>;
}

interface DetectorClass {
    new (options: {formats: string[]}): Detector;
    getSupportedFormats?: () => Promise<string[]>;
}

let native: Promise<Detector | null> | null = null;
let nativeFor: DetectorClass | undefined;

/** The browser's detector for QR codes, made once per page (again only if the global changes). */
function nativeDetector(): Promise<Detector | null> {
    const BD = (globalThis as unknown as {BarcodeDetector?: DetectorClass}).BarcodeDetector;
    if (native === null || BD !== nativeFor) {
        nativeFor = BD;
        native = (async (): Promise<Detector | null> => {
            if (!BD) {
                return null;
            }
            try {
                const formats = (await BD.getSupportedFormats?.()) ?? ['qr_code'];
                return formats.includes('qr_code') ? new BD({formats: ['qr_code']}) : null;
            } catch {
                return null;
            }
        })();
    }
    return native;
}

type JsQR = typeof import('jsqr').default;
let jsqr: Promise<JsQR> | null = null;
const loadJsQR = (): Promise<JsQR> => (jsqr ??= import('jsqr').then((m) => m.default));

/** Options of one try on a picture. */
export interface QrDecodeOptions {
    /** The picture is scaled so its longer side is at most this many pixels (0: as it is); 1000 by default. */
    max?: number;
    /**
     * Also look for a light code on dark, and with jsQR when the browser's detector found
     * nothing: slower, for a photo rather than a camera frame.
     */
    thorough?: boolean;
    /** Skip the browser's detector and read with jsQR alone (the tests use it to cover both). */
    jsqrOnly?: boolean;
}

/** The pixels of a source scaled so its longer side is at most max (0: as it is). */
function pixels(source: CanvasImageSource, w: number, h: number, max: number): ImageData | null {
    const f = max > 0 && Math.max(w, h) > max ? max / Math.max(w, h) : 1;
    const cw = Math.max(1, Math.round(w * f));
    const ch = Math.max(1, Math.round(h * f));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    if (!ctx) {
        return null;
    }
    ctx.drawImage(source, 0, 0, cw, ch);
    return ctx.getImageData(0, 0, cw, ch);
}

/**
 * One try on a picture - a camera frame, or a photo at one size - of `w` by `h` pixels. The text
 * of the first QR code found, or `null`.
 */
export async function decodeQrSource(
    source: CanvasImageSource,
    w: number,
    h: number,
    options: QrDecodeOptions = {},
): Promise<string | null> {
    const det = options.jsqrOnly === true ? null : await nativeDetector();
    if (det) {
        try {
            const found = await det.detect(source);
            if (found[0]?.rawValue) {
                return found[0].rawValue;
            }
        } catch {
            /* fall through to jsQR */
        }
        if (options.thorough !== true) {
            return null;
        }
    }
    const img = pixels(source, w, h, options.max ?? 1000);
    if (!img) {
        return null;
    }
    const read = await loadJsQR();
    const code = read(img.data, img.width, img.height, {
        inversionAttempts: options.thorough === true ? 'attemptBoth' : 'dontInvert',
    });
    return code?.data ?? null;
}

/**
 * A photo of a code (a sticker, a screen): tried at a few sizes, since a small code in a large
 * photo reads best scaled down and a close-up best near its own size. `null` when no size finds one.
 */
export async function decodeQrFile(
    file: Blob,
    options: Pick<QrDecodeOptions, 'jsqrOnly'> = {},
): Promise<string | null> {
    const bmp = await createImageBitmap(file);
    try {
        for (const max of [1200, 800, 1800, 500]) {
            const text = await decodeQrSource(bmp, bmp.width, bmp.height, {...options, max, thorough: true});
            if (text !== null) {
                return text;
            }
        }
        return null;
    } finally {
        bmp.close();
    }
}

/** Whether this page can show a live viewfinder: the camera is for secure contexts (HTTPS, localhost) only. */
export function qrCameraAvailable(): boolean {
    return (
        typeof window !== 'undefined' &&
        window.isSecureContext &&
        typeof navigator !== 'undefined' &&
        typeof (navigator.mediaDevices as MediaDevices | undefined)?.getUserMedia === 'function'
    );
}
