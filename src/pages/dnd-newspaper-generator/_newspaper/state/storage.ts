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

const read = (key: string): unknown => {
	try {
		const raw = localStorage.getItem(key);
		return raw ? JSON.parse(raw) : null;
	} catch {
		return null;
	}
};
const write = (key: string, value: unknown): boolean => {
	try {
		localStorage.setItem(key, JSON.stringify(value));
		return true;
	} catch {
		return false; // storage full (big images?) or disabled
	}
};

const infoOf = (id: string, paper: Paper): EditionInfo => ({
	id,
	name: paper.masthead.name,
	issue: paper.masthead.issue,
	date: paper.masthead.date,
	headline: paper.lead.headline,
	updated: Date.now(),
});

/** All editions, most recently edited first. */
export function listEditions(): EditionInfo[] {
	const index = read(INDEX_KEY);
	return Array.isArray(index) ? [...(index as EditionInfo[])].sort((a, b) => b.updated - a.updated) : [];
}

export function loadEdition(id: string): Paper | null {
	const raw = read(paperKey(id));
	return raw ? normalizePaper(raw) : null;
}

/** Saves an edition (new or existing). Returns false if the browser refused (usually: storage full). */
export function saveEdition(id: string, paper: Paper): boolean {
	if (!write(paperKey(id), paper)) return false;
	const others = listEditions().filter((e) => e.id !== id);
	return write(INDEX_KEY, [infoOf(id, paper), ...others]);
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
	if (legacy && !listEditions().length) {
		const id = uid();
		if (saveEdition(id, normalizePaper(legacy))) {
			setCurrentEdition(id);
			localStorage.removeItem(LEGACY_KEY);
		}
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

/** "the-daily-grimoire-no-17": for downloaded files. */
export function fileBaseName(paper: Paper) {
	const slug = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
	const number = paper.masthead.issue.match(/no\.?\s*(\d+)/i)?.[1];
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
