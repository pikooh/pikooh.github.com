// DOM measurements for laying the paper out on pages. Used by Paper's layout effect.
// All comparisons use getBoundingClientRect on both sides, so the stage zoom cancels out.

import { SHEET_WIDTH } from '../../state/model';
import { SHEET_CONTENT_WIDTH } from '../Sheet/Sheet';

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
 * "Shrink to fit": finds the zoom at which the sheet's content fills exactly one page.
 * The content is laid out wider as it shrinks, so the page width stays filled.
 * Applies the result to the DOM and returns it (Paper then renders the same value).
 */
export function fitByShrinking(sheet: HTMLElement): number {
	const inner = sheet.querySelector<HTMLElement>('.sheet-inner')!;
	const cs = getComputedStyle(sheet);
	const sheetRect = sheet.getBoundingClientRect();
	const zoom = sheetRect.width / SHEET_WIDTH;
	const available = sheetRect.height - (parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)) * zoom;

	const apply = (s: number) => {
		inner.style.zoom = String(s);
		inner.style.width = `${SHEET_CONTENT_WIDTH / s}px`;
	};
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
	return s;
}
