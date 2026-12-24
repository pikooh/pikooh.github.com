// DOM measurements for laying the paper out on pages. Used by Paper's layout effect.
// All comparisons use getBoundingClientRect on both sides, so the stage zoom cancels out.

import { SHEET_WIDTH } from '../../state/model';

/**
 * Checks the last rendered sheet for blocks sticking out at the bottom.
 * Returns new column breaks with those blocks moved to the next page, or null if everything fits.
 */
export function measureOverflow(sheet: HTMLElement, pageIndex: number, breaks: number[][]): number[][] | null {
	const limit = sheet.querySelector('.columns')!.getBoundingClientRect().bottom + 0.5;
	const columns = sheet.querySelectorAll<HTMLElement>('.column');
	// One entry per column, even for columns that never spill: a gap in this array would make
	// Paper's page count NaN (and render no pages at all).
	const next = Array.from({ length: Math.max(columns.length, breaks.length) }, (_, c) => [...(breaks[c] ?? [])]);
	let overflow = false;

	columns.forEach((colEl) => {
		const col = Number(colEl.dataset.col);
		const blocks = [...colEl.querySelectorAll<HTMLElement>(':scope > .block')];
		let k = blocks.findIndex((b) => b.getBoundingClientRect().bottom > limit);
		if (k === -1) return;
		// A block taller than a whole page stays put (it gets clipped) rather than looping forever.
		if (k === 0 && pageIndex > 0) k = 1;
		if (k >= blocks.length) return;
		const segmentStart = pageIndex === 0 ? 0 : (breaks[col]?.[pageIndex - 1] ?? 0);
		next[col][pageIndex] = segmentStart + k;
		overflow = true;
	});
	return overflow ? next : null;
}

/**
 * Blocks that stick out at the bottom of their page once the layout is done. Pagination moves
 * everything that doesn't fit to the next page, so what's left sticking out is a block longer than
 * a whole page: it stays alone on its page and its end is cut off.
 */
export function measureTooTall(sheets: HTMLElement[]): string[] {
	return sheets.flatMap((sheet) => {
		const limit = sheet.querySelector('.columns')!.getBoundingClientRect().bottom + 0.5;
		return [...sheet.querySelectorAll<HTMLElement>('.column > .block')]
			.filter((b) => b.getBoundingClientRect().bottom > limit)
			.map((b) => b.dataset.blockId!);
	});
}

/**
 * How much of the sheet's column space is used: 0 (empty) to 1 (full). Each column counts down to
 * its last block, so one short article in one of three columns is only a few percent.
 */
export function measureFill(sheet: HTMLElement): number {
	const area = sheet.querySelector('.columns')!.getBoundingClientRect();
	const columns = [...sheet.querySelectorAll('.column')];
	const used = columns.map((col) => {
		const last = col.querySelector(':scope > .block:last-child');
		return last ? Math.min(area.height, last.getBoundingClientRect().bottom - area.top) : 0;
	});
	return used.reduce((sum, h) => sum + h, 0) / (columns.length * area.height);
}

/**
 * "Shrink to fit": finds the zoom at which the sheet's content fills exactly one page.
 * The content is laid out wider as it shrinks, so the page width stays filled.
 * Applies the result to the DOM and returns it (Paper then renders the same value). `clipped`: even
 * the smallest size (35%) doesn't fit, so the bottom is cut off.
 */
export function fitByShrinking(sheet: HTMLElement): { scale: number; clipped: boolean } {
	const inner = sheet.querySelector<HTMLElement>('.sheet-inner')!;
	const cs = getComputedStyle(sheet);
	const sheetRect = sheet.getBoundingClientRect();
	const zoom = sheetRect.width / SHEET_WIDTH;
	const available = sheetRect.height - (parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)) * zoom;

	const apply = (s: number) => inner.style.setProperty('--shrink', String(s)); // see Sheet.css
	const ratio = () => inner.getBoundingClientRect().height / available;

	let s = 1;
	apply(s);
	for (let i = 0; i < 8; i++) {
		const r = ratio();
		if (r <= 1 && (r > 0.97 || s === 1)) break;
		s = Math.max(0.35, Math.min(1, s / r));
		apply(s);
	}
	for (let i = 0; i < 12 && ratio() > 1 && s > 0.35; i++) apply((s *= 0.98));
	return { scale: s, clipped: ratio() > 1.005 };
}
