/**
 * Two QR codes (version 1, error correction M) as matrices, and a canvas that draws them - the
 * pictures the scanner's tests read. `#` is a dark module.
 */
export const CODES: Record<string, string[]> = {
    'HELLO KIT': [
        '#######.#...#.#######',
        '#.....#.##..#.#.....#',
        '#.###.#..####.#.###.#',
        '#.###.#.#..##.#.###.#',
        '#.###.#...##..#.###.#',
        '#.....#..#.##.#.....#',
        '#######.#.#.#.#######',
        '........#..##........',
        '#.##.###.#.##.#..#.##',
        '.#.##....#.#####.####',
        '.###.#######......#..',
        '#.#.#...####..#.#.##.',
        '..##..#.##..#..#..#..',
        '........####..#.#.##.',
        '#######.##.##....#.##',
        '#.....#.###.....#.#..',
        '#.###.#..##.###....##',
        '#.###.#.####..##.#.#.',
        '#.###.#.##..#.####...',
        '#.....#..##..#...#...',
        '#######.#.#..#.#.#.#.',
    ],
    'SECOND CODE': [
        '#######.###.#.#######',
        '#.....#.###.#.#.....#',
        '#.###.#.###...#.###.#',
        '#.###.#..#.##.#.###.#',
        '#.###.#.#...#.#.###.#',
        '#.....#...###.#.....#',
        '#######.#.#.#.#######',
        '.........####........',
        '#..######.#.##..#.###',
        '.##.##...#..#..#.##..',
        '#.#...###.#...##.##..',
        '#.#.#...#.##...##.###',
        '####.##.#....##.##...',
        '........#..##......##',
        '#######.###.###.###.#',
        '#.....#.######..#.###',
        '#.###.#.#..##.#..####',
        '#.###.#.#..##...#.#..',
        '#.###.#...#...####.##',
        '#.....#..#...####.##.',
        '#######.#..#...###.#.',
    ],
};

/** Draws a code (or nothing, with `null`) into the canvas: `scale` pixels a module, a quiet zone of four. */
export function drawCode(
    canvas: HTMLCanvasElement,
    text: string | null,
    options: {scale?: number; inverted?: boolean} = {},
): void {
    const scale = options.scale ?? 8;
    const size = (21 + 8) * scale;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        throw new Error('no 2d context');
    }
    const light = options.inverted === true ? '#000' : '#fff';
    const dark = options.inverted === true ? '#fff' : '#000';
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, size, size);
    if (text === null) {
        return;
    }
    const rows = CODES[text];
    if (!rows) {
        throw new Error(`no fixture for ${text}`);
    }
    ctx.fillStyle = dark;
    rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
            if (row[x] === '#') {
                ctx.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale);
            }
        }
    });
}

/** A canvas with the code drawn. */
export function codeCanvas(text: string | null, options: {scale?: number; inverted?: boolean} = {}): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    drawCode(canvas, text, options);
    return canvas;
}

/** The canvas as a PNG file, as a photo picked in the file input would be. */
export function codeFile(text: string | null, options: {scale?: number; inverted?: boolean} = {}): Promise<File> {
    const canvas = codeCanvas(text, options);
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) {
                resolve(new File([blob], 'code.png', {type: 'image/png'}));
            } else {
                reject(new Error('toBlob gave nothing'));
            }
        }, 'image/png');
    });
}
