// [NAME] placeholders: written into any text, rendered with the value from the Names list.

import type { Name, Paper } from './model';

const TOKEN_RE = /\[([A-Za-z0-9 _'-]{1,30})\]/g;

export type TextPart = { text: string } | { token: string; value: string | null };

export function nameMap(names: Name[]) {
	const map = new Map<string, string>();
	for (const n of names) if (n.key.trim()) map.set(n.key.trim().toUpperCase(), n.value.trim());
	return map;
}

/** Splits text into plain parts and [NAME] tokens (value is null when the name isn't set). */
export function splitTokens(text: string, names: Map<string, string>): TextPart[] {
	const parts: TextPart[] = [];
	let last = 0;
	for (const m of text.matchAll(TOKEN_RE)) {
		if (m.index! > last) parts.push({ text: text.slice(last, m.index) });
		const key = m[1].toUpperCase();
		parts.push({ token: key, value: names.get(key) || null });
		last = m.index! + m[0].length;
	}
	if (last < text.length) parts.push({ text: text.slice(last) });
	return parts;
}

/** All [NAME] tokens used anywhere in the paper that have no value. */
export function findUnfilled(paper: Paper): string[] {
	const names = nameMap(paper.names);
	const texts = [
		...Object.values(paper.masthead),
		...Object.values(paper.lead),
		...paper.columns.flat().flatMap((b) => [
			b.kicker ?? '',
			b.title,
			b.body ?? '',
			b.footer ?? '',
			...(b.items ?? []).flatMap((i) => [i.label, i.text]),
		]),
	];
	const missing = new Set<string>();
	for (const t of texts) for (const m of t.matchAll(TOKEN_RE)) {
		const key = m[1].toUpperCase();
		if (!names.get(key)) missing.add(key);
	}
	return [...missing];
}
