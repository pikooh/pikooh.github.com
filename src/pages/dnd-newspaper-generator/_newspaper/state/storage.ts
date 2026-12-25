// Saving to the browser (one entry per edition) and to/from files.
//
// localStorage layout:
//   dnd-newspaper:editions       index: EditionInfo[] (for the editions menu, without loading every paper)
//   dnd-newspaper:edition:<id>   one Paper per edition
//   dnd-newspaper:current        id of the edition that was open last
// Before editions existed, the single paper lived under dnd-newspaper:v1; it's migrated on first load.

import { normalizePaper, uid, type Paper } from './model';

const LEGACY_KEY = 'dnd-newspaper:v1';
const INDEX_KEY = 'dnd-newspaper:editions';
const CURRENT_KEY = 'dnd-newspaper:current';
const paperKey = (id: string) => `dnd-newspaper:edition:${id}`;

/** What the editions menu shows about an edition. */
export interface EditionInfo {
	id: string;
	name: string;
	issue: string;
	date: string;
	headline: string;
	/** Last saved, ms since epoch. */
	updated: number;
}

// The browser's storage can refuse (full, or disabled in some private windows), so every access
// goes through these: they return null / false instead of throwing.
const getText = (key: string): string | null => {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
};
const setText = (key: string, text: string): boolean => {
	try {
		localStorage.setItem(key, text);
		return true;
	} catch {
		return false; // storage full (big images?) or disabled
	}
};
const read = (key: string): unknown => {
	try {
		return JSON.parse(getText(key) ?? 'null');
	} catch {
		return null;
	}
};
const write = (key: string, value: unknown): boolean => setText(key, JSON.stringify(value));

const infoOf = (id: string, paper: Paper): EditionInfo => ({
	id,
	name: paper.masthead.name,
	issue: paper.masthead.issue,
	date: paper.masthead.date,
	headline: paper.lead.headline,
	updated: Date.now(),
});

/** All editions, most recently edited first. Damaged entries are skipped (a broken list mustn't break the page). */
export function listEditions(): EditionInfo[] {
	const index = read(INDEX_KEY);
	if (!Array.isArray(index)) return [];
	return index
		.filter((e): e is EditionInfo => !!e && typeof e === 'object' && typeof e.id === 'string')
		.sort((a, b) => (Number(b.updated) || 0) - (Number(a.updated) || 0));
}

export function loadEdition(id: string): Paper | null {
	const raw = read(paperKey(id));
	try {
		return raw ? normalizePaper(raw) : null;
	} catch {
		return null; // too damaged to read
	}
}

/**
 * Whether the saved text of a paper has the same content as `json` (the paper being saved). Both are
 * tidied up first (normalizePaper), so fields stored in a different order don't count as a change.
 * That's slow for big papers (images), so the lengths are compared first: a different field order
 * doesn't change the length, and while you type the lengths almost always differ.
 */
function sameContent(savedText: string | null, json: string): boolean {
	if (savedText === null || savedText.length !== json.length) return false;
	if (savedText === json) return true;
	try {
		return JSON.stringify(normalizePaper(JSON.parse(savedText))) === JSON.stringify(normalizePaper(JSON.parse(json)));
	} catch {
		return false;
	}
}

/** Saves an edition (new or existing). Returns false if the browser refused (usually: storage full). */
export function saveEdition(id: string, paper: Paper): boolean {
	const json = JSON.stringify(paper);
	const editions = listEditions();
	const listed = editions.some((e) => e.id === id);
	// Unchanged (e.g. just opened): nothing to do, and its "edited" time stays as it was.
	if (listed && sameContent(getText(paperKey(id)), json)) return true;

	if (!setText(paperKey(id), json)) return false;
	if (write(INDEX_KEY, [infoOf(id, paper), ...editions.filter((e) => e.id !== id)])) return true;
	// The paper was saved but couldn't be added to the list: a new one would be stored but never shown
	// (taking up space for nothing), so take it out again.
	if (!listed) localStorage.removeItem(paperKey(id));
	return false;
}

export function deleteEdition(id: string) {
	localStorage.removeItem(paperKey(id));
	write(INDEX_KEY, listEditions().filter((e) => e.id !== id));
}

export const setCurrentEdition = (id: string) => write(CURRENT_KEY, id);

/**
 * How much this tool keeps in the browser, for bug reports ("storage full" is a likely cause).
 * Sizes are in characters, which is what the browser's limit counts (usually about 5 million).
 */
export function storageUsage(): { editions: number; totalChars: number } {
	let totalChars = 0;
	for (let i = 0; i < localStorage.length; i++) {
		const key = localStorage.key(i)!;
		if (key.startsWith('dnd-newspaper:')) totalChars += key.length + (localStorage.getItem(key)?.length ?? 0);
	}
	return { editions: listEditions().length, totalChars };
}

/** The edition to open on page load: the last one open, or the most recent. Migrates the pre-editions paper. */
export function loadCurrentEdition(): { id: string; paper: Paper } | null {
	const legacy = read(LEGACY_KEY);
	if (legacy) {
		const id = uid();
		const paper = normalizePaper(legacy);
		// Storage full: open it from memory instead (autosave will say the browser is full).
		if (!saveEdition(id, paper)) return { id, paper };
		setCurrentEdition(id);
		localStorage.removeItem(LEGACY_KEY);
	}
	const current = read(CURRENT_KEY);
	const ids = [typeof current === 'string' ? current : '', ...listEditions().map((e) => e.id)];
	for (const id of ids) {
		const paper = id ? loadEdition(id) : null;
		if (paper) return { id, paper };
	}
	return null;
}

// ── Files ──

export function downloadPaper(paper: Paper) {
	const url = URL.createObjectURL(new Blob([JSON.stringify(paper, null, 2)], { type: 'application/json' }));
	downloadUrl(url, `${fileBaseName(paper)}.json`);
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readPaperFile(file: File): Promise<Paper> {
	return normalizePaper(JSON.parse(await file.text()));
}

/**
 * "the-daily-grimoire-no-17": the name of the paper and the first number in its issue ("No. 17",
 * "Number 17, Probably"), for downloaded files and PDFs.
 */
export function fileBaseName(paper: Paper) {
	const slug = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
	const number = paper.masthead.issue.match(/\d+/)?.[0];
	return [slug(paper.masthead.name) || 'newspaper', number && `no-${number}`].filter(Boolean).join('-');
}

export function downloadUrl(url: string, filename: string) {
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.append(a);
	a.click();
	a.remove();
}
