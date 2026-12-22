// Saving to the browser and to/from files.

import { normalizePaper, type Paper } from './model';

const STORAGE_KEY = 'dnd-newspaper:v1';

export function loadPaper(): Paper | null {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		return raw ? normalizePaper(JSON.parse(raw)) : null;
	} catch {
		return null;
	}
}

/** Returns false if the browser refused (usually: storage full because of large images). */
export function savePaper(paper: Paper): boolean {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(paper));
		return true;
	} catch {
		return false;
	}
}

export function downloadPaper(paper: Paper) {
	const name =
		paper.masthead.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'newspaper';
	const url = URL.createObjectURL(new Blob([JSON.stringify(paper, null, 2)], { type: 'application/json' }));
	const a = document.createElement('a');
	a.href = url;
	a.download = `${name}.json`;
	document.body.append(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readPaperFile(file: File): Promise<Paper> {
	return normalizePaper(JSON.parse(await file.text()));
}
