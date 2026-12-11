import {fireEvent, render, screen, waitFor} from '@testing-library/svelte';
import {flushSync} from 'svelte';
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../css/app.css';
import {i18n} from '../i18n/i18n.svelte.js';
import {codeFile, drawCode} from '../qr/qrFixture.test.helper.js';
import QrScanner from './QrScanner.svelte';

/**
 * The scanner hands the text of a code to the app: from a photo picked in the file input, or from
 * the live camera - here a canvas's stream stands in for the camera, with the code drawn on it.
 */
const hasLayout = document.body.getBoundingClientRect().width > 0;

const part = (what: string): HTMLElement => screen.getByTestId(`qr-${what}`);

async function pick(file: File): Promise<void> {
    const input = part('file') as HTMLInputElement;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    await fireEvent.change(input);
}

interface FakeCamera {
    show: (text: string | null) => void;
    stopped: () => boolean;
    stop: () => void;
}

/** getUserMedia answers a canvas's stream; `show` draws the code the camera sees. */
function fakeCamera(): FakeCamera {
    const canvas = document.createElement('canvas');
    let shown: string | null = null;
    drawCode(canvas, null);
    const stream = canvas.captureStream(10);
    // a canvas stream sends a frame only when the canvas is drawn
    const redraw = setInterval(() => {
        drawCode(canvas, shown);
    }, 50);
    vi.spyOn(navigator.mediaDevices, 'getUserMedia').mockResolvedValue(stream);
    return {
        show: (text) => {
            shown = text;
        },
        stopped: () => stream.getTracks().every((track) => track.readyState === 'ended'),
        stop: () => {
            clearInterval(redraw);
        },
    };
}

let camera: FakeCamera | undefined;

afterEach(() => {
    camera?.stop();
    camera = undefined;
    vi.restoreAllMocks();
    i18n.language = 'en';
});

describe('QrScanner', () => {
    it('reads a photo and hands its text over', async () => {
        const onresult = vi.fn(() => true);
        render(QrScanner, {props: {onresult, testId: 'qr'}});
        expect(part('photo').textContent).toBe('Photo of the code');
        expect(part('note').hidden).toBe(true);
        await pick(await codeFile('HELLO KIT'));
        await waitFor(() => {
            expect(onresult).toHaveBeenCalledWith('HELLO KIT');
        });
        expect(part('note').hidden).toBe(true);
    });

    it('says so when the photo has no code, in the page language', async () => {
        const onresult = vi.fn();
        render(QrScanner, {props: {onresult, testId: 'qr'}});
        i18n.language = 'de';
        flushSync();
        expect(part('photo').textContent).toBe('Foto des Codes');
        expect(part('camera').textContent).toContain('Kamera');
        await pick(await codeFile(null));
        await waitFor(() => {
            expect(part('note').textContent).toContain('Im Foto wurde kein QR-Code gefunden');
        });
        expect(part('note').hidden).toBe(false);
        expect(onresult).not.toHaveBeenCalled();
    });

    it('says so when the file is no picture', async () => {
        render(QrScanner, {props: {onresult: vi.fn(), testId: 'qr'}});
        await pick(new File(['text'], 'a.txt', {type: 'text/plain'}));
        await waitFor(() => {
            expect(part('note').textContent).toContain('The photo could not be read:');
        });
    });

    it("takes the app's labels and the capture hint", () => {
        render(QrScanner, {
            props: {
                onresult: vi.fn(),
                testId: 'qr',
                photoLabel: 'Photo of a sticker',
                cameraLabel: 'Scan',
                stopLabel: 'Done',
                capture: 'environment',
            },
        });
        expect(part('photo').textContent).toBe('Photo of a sticker');
        expect(part('camera').textContent).toContain('Scan');
        expect(part('camera').textContent).toContain('Done');
        expect(part('file').getAttribute('capture')).toBe('environment');
        expect(part('file').getAttribute('accept')).toBe('image/*');
    });

    it('opens the photo picker from its button, and disables both buttons', async () => {
        const {rerender} = render(QrScanner, {props: {onresult: vi.fn(), testId: 'qr'}});
        const click = vi.spyOn(part('file'), 'click').mockImplementation(() => undefined);
        await fireEvent.click(part('photo'));
        expect(click).toHaveBeenCalledOnce();
        await rerender({disabled: true});
        expect((part('photo') as HTMLButtonElement).disabled).toBe(true);
        expect((part('camera') as HTMLButtonElement).disabled).toBe(true);
    });

    it('offers a photo only where there is no camera', () => {
        vi.spyOn(navigator, 'mediaDevices', 'get').mockReturnValue(undefined as unknown as MediaDevices);
        render(QrScanner, {props: {onresult: vi.fn(), testId: 'qr'}});
        expect(screen.queryByTestId('qr-camera')).toBeNull();
        expect(screen.getByText('The live camera needs the page over HTTPS; a photo works here.')).toBeTruthy();
    });

    it('says so when the camera cannot be opened', async () => {
        vi.spyOn(navigator.mediaDevices, 'getUserMedia').mockRejectedValue(new Error('Permission denied'));
        render(QrScanner, {props: {onresult: vi.fn(), testId: 'qr'}});
        await fireEvent.click(part('camera'));
        await waitFor(() => {
            expect(part('note').textContent).toContain('The camera could not be opened: Permission denied');
        });
        expect(screen.queryByTestId('qr-video')).toBeNull();
        expect(part('camera').getAttribute('aria-pressed')).toBe('false');
    });

    it('reads a code from the camera and closes the single-shot viewfinder', async () => {
        camera = fakeCamera();
        const onresult = vi.fn(() => true);
        render(QrScanner, {props: {onresult, testId: 'qr'}});
        const toggle = part('camera');
        const closedWidth = toggle.getBoundingClientRect().width;
        await fireEvent.click(toggle);
        await waitFor(() => {
            expect(screen.getByTestId('qr-video')).toBeTruthy();
        });
        expect(toggle.getAttribute('aria-pressed')).toBe('true');
        expect(toggle.dataset['qr']).toBe('stop');
        expect(screen.getByText('Hold the code in front of the camera.')).toBeTruthy();
        if (hasLayout) {
            // the button keeps its box whichever label it shows
            expect(toggle.getBoundingClientRect().width).toBe(closedWidth);
        }
        camera.show('HELLO KIT');
        await waitFor(
            () => {
                expect(onresult).toHaveBeenCalledWith('HELLO KIT');
            },
            {timeout: 5000},
        );
        await waitFor(() => {
            expect(screen.queryByTestId('qr-video')).toBeNull();
        });
        expect(camera.stopped()).toBe(true);
        expect(toggle.dataset['qr']).toBe('camera');
    });

    it('keeps the viewfinder open for a code the app does not take', async () => {
        camera = fakeCamera();
        const onresult = vi.fn(() => Promise.resolve(false));
        render(QrScanner, {props: {onresult, testId: 'qr'}});
        await fireEvent.click(part('camera'));
        camera.show('HELLO KIT');
        await waitFor(
            () => {
                expect(onresult).toHaveBeenCalledWith('HELLO KIT');
            },
            {timeout: 5000},
        );
        await new Promise((resolve) => setTimeout(resolve, 600));
        expect(screen.getByTestId('qr-video')).toBeTruthy();
        // the same code is not reported again at once
        expect(onresult).toHaveBeenCalledTimes(1);
        await fireEvent.click(part('camera'));
        expect(screen.queryByTestId('qr-video')).toBeNull();
        expect(camera.stopped()).toBe(true);
    });

    it('reads one code after another when continuous', async () => {
        camera = fakeCamera();
        const onresult = vi.fn();
        render(QrScanner, {props: {onresult, continuous: true, testId: 'qr'}});
        await fireEvent.click(part('camera'));
        await waitFor(() => {
            expect(screen.getByText('Hold one code after another in front of the camera.')).toBeTruthy();
        });
        camera.show('HELLO KIT');
        await waitFor(
            () => {
                expect(onresult).toHaveBeenCalledWith('HELLO KIT');
            },
            {timeout: 5000},
        );
        camera.show('SECOND CODE');
        await waitFor(
            () => {
                expect(onresult).toHaveBeenCalledWith('SECOND CODE');
            },
            {timeout: 5000},
        );
        expect(onresult).toHaveBeenCalledTimes(2);
        expect(screen.getByTestId('qr-video')).toBeTruthy();
    });

    it('stops the camera when it goes away', async () => {
        camera = fakeCamera();
        const {unmount} = render(QrScanner, {props: {onresult: vi.fn(), testId: 'qr'}});
        await fireEvent.click(part('camera'));
        await waitFor(() => {
            expect(screen.getByTestId('qr-video')).toBeTruthy();
        });
        unmount();
        expect(camera.stopped()).toBe(true);
    });
});
