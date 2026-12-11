import {afterEach, describe, expect, it, vi} from 'vitest';

import {decodeQrFile, decodeQrSource, qrCameraAvailable} from './decode.js';
import {codeCanvas, codeFile} from './qrFixture.test.helper.js';

/** A picture in, the code's text out: the browser's detector where there is one, jsQR otherwise. */
describe('decodeQrSource', () => {
    it('reads a code with jsQR', async () => {
        const canvas = codeCanvas('HELLO KIT');
        expect(await decodeQrSource(canvas, canvas.width, canvas.height, {jsqrOnly: true})).toBe('HELLO KIT');
    });

    it('reads a code scaled down to max', async () => {
        const canvas = codeCanvas('SECOND CODE', {scale: 20});
        expect(await decodeQrSource(canvas, canvas.width, canvas.height, {jsqrOnly: true, max: 300})).toBe(
            'SECOND CODE',
        );
    });

    it('answers null where there is no code', async () => {
        const canvas = codeCanvas(null);
        expect(await decodeQrSource(canvas, canvas.width, canvas.height, {jsqrOnly: true})).toBeNull();
    });

    it('reads a light code on dark only when thorough', async () => {
        const canvas = codeCanvas('HELLO KIT', {inverted: true});
        expect(await decodeQrSource(canvas, canvas.width, canvas.height, {jsqrOnly: true})).toBeNull();
        expect(await decodeQrSource(canvas, canvas.width, canvas.height, {jsqrOnly: true, thorough: true})).toBe(
            'HELLO KIT',
        );
    });

    it('reads with or without the browser detector, whichever this browser has', async () => {
        const canvas = codeCanvas('HELLO KIT');
        expect(await decodeQrSource(canvas, canvas.width, canvas.height, {thorough: true})).toBe('HELLO KIT');
    });
});

describe('decodeQrFile', () => {
    it('reads a photo', async () => {
        expect(await decodeQrFile(await codeFile('SECOND CODE'), {jsqrOnly: true})).toBe('SECOND CODE');
    });

    it('answers null for a photo without a code', async () => {
        expect(await decodeQrFile(await codeFile(null), {jsqrOnly: true})).toBeNull();
    });

    it('fails for a file that is no picture', async () => {
        await expect(decodeQrFile(new Blob(['not a picture'], {type: 'text/plain'}))).rejects.toThrow();
    });
});

describe('the browser detector', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    /** The module, which makes a new detector when the global changed. */
    const fresh = (): Promise<typeof import('./decode.js')> => import('./decode.js');

    it('answers what BarcodeDetector found, and skips jsQR on a frame it found nothing in', async () => {
        const found: string[][] = [['FROM DETECTOR'], []];
        const detect = vi.fn(() => Promise.resolve((found.shift() ?? []).map((rawValue) => ({rawValue}))));
        const created = vi.fn();
        vi.stubGlobal(
            'BarcodeDetector',
            class {
                static getSupportedFormats = (): Promise<string[]> => Promise.resolve(['qr_code', 'ean_13']);
                constructor(options: {formats: string[]}) {
                    created(options);
                }
                detect = detect;
            },
        );
        const mod = await fresh();
        const canvas = codeCanvas('HELLO KIT');
        expect(await mod.decodeQrSource(canvas, canvas.width, canvas.height)).toBe('FROM DETECTOR');
        expect(created).toHaveBeenCalledWith({formats: ['qr_code']});
        // a frame the detector finds nothing in is not handed to jsQR (it would cost a frame's time)
        expect(await mod.decodeQrSource(canvas, canvas.width, canvas.height)).toBeNull();
        // a thorough try falls back to jsQR
        expect(await mod.decodeQrSource(canvas, canvas.width, canvas.height, {thorough: true})).toBe('HELLO KIT');
    });

    it('falls back to jsQR when the detector cannot read QR codes or fails', async () => {
        vi.stubGlobal(
            'BarcodeDetector',
            class {
                static getSupportedFormats = (): Promise<string[]> => Promise.resolve(['ean_13']);
                detect = (): Promise<never> => Promise.reject(new Error('unused'));
            },
        );
        let mod = await fresh();
        const canvas = codeCanvas('HELLO KIT');
        expect(await mod.decodeQrSource(canvas, canvas.width, canvas.height)).toBe('HELLO KIT');

        vi.stubGlobal(
            'BarcodeDetector',
            class {
                static getSupportedFormats = (): Promise<string[]> => Promise.reject(new Error('no formats'));
                detect = (): Promise<never> => Promise.reject(new Error('unused'));
            },
        );
        mod = await fresh();
        expect(await mod.decodeQrSource(canvas, canvas.width, canvas.height)).toBe('HELLO KIT');

        vi.stubGlobal(
            'BarcodeDetector',
            class {
                detect = (): Promise<never> => Promise.reject(new Error('detector broke'));
            },
        );
        mod = await fresh();
        expect(await mod.decodeQrSource(canvas, canvas.width, canvas.height, {thorough: true})).toBe('HELLO KIT');
        expect(await mod.decodeQrSource(canvas, canvas.width, canvas.height)).toBeNull();
    });
});

describe('qrCameraAvailable', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('is true on a secure page with a camera API', () => {
        expect(qrCameraAvailable()).toBe(window.isSecureContext);
    });

    it('is false without the camera API', () => {
        vi.spyOn(navigator, 'mediaDevices', 'get').mockReturnValue(undefined as unknown as MediaDevices);
        expect(qrCameraAvailable()).toBe(false);
    });
});
