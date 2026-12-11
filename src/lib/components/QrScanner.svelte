<script lang="ts">
    import {onDestroy, tick} from 'svelte';

    import {t as kitT} from '../i18n/i18n.svelte.js';
    import {decodeQrFile, decodeQrSource, qrCameraAvailable} from '../qr/decode.js';

    /**
     * Reads QR codes and hands their text to the app - nothing more: what the text is (a device
     * key, a Wi-Fi network) is the app's to decide.
     *
     * - **A photo** of the code always works, over plain HTTP too: the button opens the file
     *   picker, which on a phone offers the camera app (`capture` opens the camera directly, but
     *   then the gallery is out of reach). The photo is read in the browser.
     * - **A live viewfinder** where the page is a secure context (HTTPS, or localhost), which the
     *   camera requires; elsewhere a line says so. A single-shot viewfinder closes when the app
     *   takes a code; with `continuous` it stays open for the next one (a pile of stickers), and
     *   the same code is not reported twice in a row within four seconds.
     * - The browser's `BarcodeDetector` reads where there is one, jsQR otherwise, loaded on the
     *   first read.
     *
     * The camera button keeps its width whether it opens or closes the camera.
     */
    interface Props {
        /**
         * A code was read. Answer `false` when the app does not take it (a code of the wrong
         * kind): a single-shot viewfinder then stays open. Anything else counts as taken.
         */
        onresult: (text: string) => unknown;
        /** The viewfinder stays open for one code after another. */
        continuous?: boolean;
        /** The buttons are disabled (an open viewfinder can still be closed). */
        disabled?: boolean;
        /** The photo button's label; the kit's "Photo of the code" by default. */
        photoLabel?: string | undefined;
        /** The camera button's label; the kit's "Camera" by default. */
        cameraLabel?: string | undefined;
        /** The label that closes the viewfinder; the kit's "Close the camera" by default. */
        stopLabel?: string | undefined;
        /** Passed to the file input: a phone opens its camera directly instead of offering a choice. */
        capture?: 'environment' | 'user' | undefined;
        /** Prefix of the parts' test ids (`<testId>-photo`, `-file`, `-camera`, `-video`, `-note`). */
        testId?: string | undefined;
    }

    let {
        onresult,
        continuous = false,
        disabled = false,
        photoLabel = undefined,
        cameraLabel = undefined,
        stopLabel = undefined,
        capture = undefined,
        testId = undefined,
    }: Props = $props();

    /** A camera frame is tried this often. */
    const FRAME_MS = 250;
    /** The same code is reported again only after this long. */
    const REPEAT_MS = 4000;

    let file = $state<HTMLInputElement | undefined>(undefined);
    let video = $state<HTMLVideoElement | undefined>(undefined);
    let stream: MediaStream | null = null;
    let live = $state(false);
    let opening = $state(false);
    let note = $state('');
    let reading = false;
    let last = '';
    let lastAt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let destroyed = false;
    const canCamera = qrCameraAvailable();

    const photoText = $derived(photoLabel ?? kitT('Photo of the code'));
    const cameraText = $derived(cameraLabel ?? kitT('Camera'));
    const stopText = $derived(stopLabel ?? kitT('Close the camera'));
    const part = (what: string): string | undefined => (testId === undefined ? undefined : `${testId}-${what}`);

    async function report(text: string): Promise<boolean> {
        reading = true;
        try {
            return (await onresult(text)) !== false;
        } finally {
            reading = false;
        }
    }

    async function photo(event: Event): Promise<void> {
        const input = event.currentTarget as HTMLInputElement;
        const picked = input.files?.[0];
        input.value = '';
        if (!picked) {
            return;
        }
        note = kitT('Reading the photo…');
        try {
            const text = await decodeQrFile(picked);
            note =
                text === null
                    ? kitT(
                          'No QR code found in the photo. Take it closer and sharper, with the whole code in the picture.',
                      )
                    : '';
            if (text !== null) {
                await report(text);
            }
        } catch (err) {
            note = kitT('The photo could not be read: {reason}', {reason: (err as Error).message});
        }
    }

    async function start(): Promise<void> {
        note = '';
        opening = true;
        try {
            stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment'}, audio: false});
        } catch (err) {
            note = kitT('The camera could not be opened: {reason}', {reason: (err as Error).message});
            return;
        } finally {
            opening = false;
        }
        if (destroyed) {
            stop();
            return;
        }
        live = true;
        await tick();
        if (!video) {
            return;
        }
        video.srcObject = stream;
        await video.play().catch(() => undefined);
        next();
    }

    function stop(): void {
        clearTimeout(timer);
        stream?.getTracks().forEach((track) => {
            track.stop();
        });
        stream = null;
        live = false;
    }

    function next(): void {
        timer = setTimeout(() => {
            void frame();
        }, FRAME_MS);
    }

    async function frame(): Promise<void> {
        if (!live || !video) {
            return;
        }
        if (!reading && video.readyState >= 2 && video.videoWidth > 0) {
            const text = await decodeQrSource(video, video.videoWidth, video.videoHeight, {max: 800}).catch(() => null);
            const now = Date.now();
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- the camera may have closed while it read
            if (live && text !== null && (text !== last || now - lastAt > REPEAT_MS)) {
                last = text;
                lastAt = now;
                const taken = await report(text);
                if (taken && !continuous) {
                    stop();
                    return;
                }
            }
        }
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- the camera may have closed while it read
        if (live) {
            next();
        }
    }

    onDestroy(() => {
        destroyed = true;
        stop();
    });
</script>

<div class="qr-scanner" data-testid={testId}>
    <div class="qr-buttons">
        <button
            type="button"
            class="hmm-button"
            {disabled}
            onclick={() => file?.click()}
            data-qr="photo"
            data-testid={part('photo')}>{photoText}</button
        >
        <input
            bind:this={file}
            type="file"
            accept="image/*"
            {capture}
            hidden
            onchange={photo}
            data-qr="file"
            data-testid={part('file')}
        />
        {#if canCamera}
            <!-- One button for both: both labels share its cell, so it keeps its width. -->
            <button
                type="button"
                class="hmm-button qr-toggle"
                disabled={live ? false : disabled || opening}
                aria-pressed={live}
                onclick={() => (live ? stop() : void start())}
                data-qr={live ? 'stop' : 'camera'}
                data-testid={part('camera')}
            >
                <span class:qr-off={live}>{cameraText}</span>
                <span class:qr-off={!live} aria-hidden={!live}>{stopText}</span>
            </button>
        {/if}
    </div>
    {#if !canCamera}
        <p class="qr-hint" data-qr="no-camera">
            {kitT('The live camera needs the page over HTTPS; a photo works here.')}
        </p>
    {/if}
    {#if live}
        <div class="qr-view">
            <video bind:this={video} playsinline muted data-testid={part('video')}></video>
            <div class="qr-frame" aria-hidden="true"></div>
        </div>
        <p class="qr-hint">
            {continuous
                ? kitT('Hold one code after another in front of the camera.')
                : kitT('Hold the code in front of the camera.')}
        </p>
    {/if}
    <p class="qr-note" role="status" aria-live="polite" data-qr="note" data-testid={part('note')} hidden={note === ''}>
        {note}
    </p>
</div>

<style>
    .qr-buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
    }

    .qr-toggle {
        display: inline-grid;
    }

    .qr-toggle > span {
        grid-area: 1 / 1;
    }

    .qr-toggle > .qr-off {
        visibility: hidden;
    }

    .qr-hint,
    .qr-note {
        margin: 4px 0 0;
        color: var(--hmm-fg-muted);
        font-size: var(--hmm-font-size-small);
    }

    .qr-note[hidden] {
        display: none;
    }

    .qr-view {
        position: relative;
        max-width: 420px;
        margin-top: 8px;
        overflow: hidden;
        border-radius: 6px;
        background: var(--hmm-bg-sunken);
    }

    .qr-view video {
        display: block;
        width: 100%;
        height: auto;
    }

    .qr-frame {
        position: absolute;
        inset: 18%;
        border: 2px solid var(--hmm-accent);
        border-radius: 8px;
        box-shadow: 0 0 0 999px var(--hmm-backdrop);
        pointer-events: none;
    }
</style>
