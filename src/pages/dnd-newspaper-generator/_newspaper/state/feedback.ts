// Feedback and bug reports go out by e-mail (there's no server): a mailto: link with the subject,
// and for bug reports a body with the details already filled in.

import { TYPE_LABELS, type Paper } from './model';
import { storageUsage } from './storage';
import type { Action } from './reducer';

// Put together here rather than written out in one piece, so it's a little harder for spam bots to find.
const FEEDBACK_EMAIL = ['philipp.christen+dnd-newspaper', 'gmail.com'].join('@');

/** A link that opens a new e-mail to the feedback address. */
export function mailLink(subject: string, body?: string): string {
	const query = `subject=${encodeURIComponent(subject)}` + (body ? `&body=${encodeURIComponent(body)}` : '');
	return `mailto:${FEEDBACK_EMAIL}?${query}`;
}

// The last few changes to the paper, for bug reports. Only the kind of change ("addBlock",
// "setField"...) and when, never any text from the paper.
const recent: { type: string; at: number }[] = [];

/** Called for every change (see EditorContext). */
export function rememberAction(action: Action) {
	recent.push({ type: action.type, at: Date.now() });
	if (recent.length > 30) recent.shift();
}

/** "setField x14 (3s ago)": the recent changes, oldest first, with repeats (like typing) counted once. */
function describeRecent(): string {
	const runs: { type: string; count: number; at: number }[] = [];
	for (const { type, at } of recent) {
		const last = runs.at(-1);
		if (last?.type === type) {
			last.count++;
			last.at = at;
		} else runs.push({ type, count: 1, at });
	}
	const now = Date.now();
	return runs
		.slice(-8)
		.map((r) => `${r.type}${r.count > 1 ? ` x${r.count}` : ''} (${Math.round((now - r.at) / 1000)}s ago)`)
		.join(', ');
}

/** "1 page", "3 pages". */
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** "1.2 MB": a size in characters, for reading at a glance. */
const size = (chars: number) => (chars >= 1e6 ? `${(chars / 1e6).toFixed(1)} MB` : `${Math.ceil(chars / 1000)} KB`);

/**
 * The body of a bug report e-mail: room for the user's own words, then the details.
 * `pages`: how many pages the paper ran onto, if it got that far.
 */
export function bugReport(error: Error, paper: Paper, pages?: number): string {
	// "3 article, 1 advert": how many blocks of each kind.
	const perType = new Map<string, number>();
	for (const block of paper.columns.flat()) {
		const label = TYPE_LABELS[block.type].toLowerCase();
		perType.set(label, (perType.get(label) ?? 0) + 1);
	}
	const counts = [...perType].map(([label, n]) => `${n} ${label}`).join(', ');
	const stack = (error.stack ?? '').split('\n').slice(0, 8).join('\n');

	// Storage: reading it could fail too (e.g. blocked in a private window), which shouldn't stop the report.
	let storage = 'unknown';
	try {
		const { editions, totalChars } = storageUsage();
		storage = `${count(editions, 'saved paper')}, ${size(totalChars)} in total; this paper is ${size(JSON.stringify(paper).length)}`;
	} catch {}
	const images = paper.columns.flat().filter((b) => b.image).length;

	return [
		'What were you doing when it happened?',
		'',
		'',
		'',
		'--- Details (filled in automatically) ---',
		`Error: ${error.message}`,
		`Last changes: ${describeRecent() || 'none'}`,
		`Paper: ${paper.theme} style, ${paper.columnCount} columns, ${paper.pageSize}, too long: ${paper.overflow === 'shrink' ? 'shrink to fit' : 'new page'}; ${pages ? count(pages, 'page') : 'pages unknown'}`,
		`Blocks: ${counts || 'none'} (${images} with a picture)`,
		`Storage: ${storage}`,
		`Browser: ${navigator.userAgent}`,
		`Page: ${location.href}`,
		'',
		stack,
	].join('\n');
}
