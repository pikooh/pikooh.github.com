// Exports the paper as JPEG images (one per page), for virtual tabletops and chat.
//
// html-to-image copies each sheet into an SVG <foreignObject>, so the browser itself draws it:
// fonts, image filters and the paper texture come out exactly as on screen.

import { toCanvas } from 'html-to-image';
import { downloadUrl } from '../state/storage';

/** 900px sheets × 2 = 1800px wide images: crisp when zoomed in on a VTT. */
const PIXEL_RATIO = 2;
/** JPEG, not PNG: the paper grain makes PNGs ~6 MB a page; this is ~1 MB and looks the same. */
const JPEG_QUALITY = 0.9;

/**
 * The paper texture is an SVG noise filter. Filters inside nested SVG images aren't run when exporting
 * (the texture would come out solid black), so swap it for a PNG copy, drawn here by the browser.
 */
async function withRasterizedTexture(backgroundImage: string): Promise<string> {
	const svg = backgroundImage.match(/url\("(data:image\/svg\+xml[^"]+)"\)/);
	if (!svg) return backgroundImage;
	const img = new Image();
	img.src = svg[1];
	await img.decode();
	const canvas = document.createElement('canvas');
	canvas.width = img.naturalWidth || 240;
	canvas.height = img.naturalHeight || 240;
	canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
	return backgroundImage.replace(svg[0], `url("${canvas.toDataURL('image/png')}")`);
}

/** Renders every sheet and downloads `<base>.jpg` (or `<base>-page-N.jpg`). Returns the number of pages. */
export async function exportPages(base: string): Promise<number> {
	const sheets = [...document.querySelectorAll<HTMLElement>('.sheets > .sheet')];
	await document.fonts.ready;
	const root = document.documentElement;
	root.classList.add('is-exporting'); // hides selection outlines, ✕ buttons, hints (see App.css)
	try {
		// All pages share the same paper texture: convert it once.
		const backgroundImage = await withRasterizedTexture(getComputedStyle(sheets[0]).backgroundImage);
		for (const [i, sheet] of sheets.entries()) {
			const style = getComputedStyle(sheet);
			const canvas = await toCanvas(sheet, {
				pixelRatio: PIXEL_RATIO,
				// The sheets are zoomed to fit the screen; export them at their real size.
				width: parseFloat(style.width),
				height: parseFloat(style.height),
				style: { margin: '0', boxShadow: 'none', backgroundImage },
			});
			const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', JPEG_QUALITY));
			if (!blob) throw new Error('Rendering failed');
			const url = URL.createObjectURL(blob);
			downloadUrl(url, sheets.length === 1 ? `${base}.jpg` : `${base}-page-${i + 1}.jpg`);
			setTimeout(() => URL.revokeObjectURL(url), 5000);
		}
	} finally {
		root.classList.remove('is-exporting');
	}
	return sheets.length;
}
