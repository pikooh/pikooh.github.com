// The newspaper's data model: types, constants and pure helpers.
// Nothing in here touches React or the DOM.

import {
	BLOCKS,
	BLOCK_TYPES,
	LEADS,
	MASTHEAD_DEFAULT,
	type BlockContent,
	type BlockImage,
	type BlockType,
	type ImageTone,
	type Item,
	type LeadContent,
	type Template,
	type Variant,
} from './templates';

import { pick, shuffle } from './random';

export * from './templates';

export interface Block extends BlockContent {
	id: string;
	type: BlockType;
	variant: Variant;
}

/** A reusable name: writing [KEY] in any text renders as its value. */
export interface Name {
	key: string;
	value: string;
}

export type Masthead = typeof MASTHEAD_DEFAULT;
export type PageSize = 'a4' | 'letter';
export type Overflow = 'pages' | 'shrink';

/** Newspaper styles. Each one is a `.paper[data-theme='...']` block in styles/ (theme.css, themes/). */
export const THEMES = [
	{ id: 'classic', label: 'Classic', hint: 'An old-timey broadsheet' },
	{ id: 'elven', label: 'Elven', hint: 'Elegant, with flourishes and gilded initials' },
	{ id: 'rough', label: 'Rough', hint: 'Hand-made feel, for orcs, pirates and other rabble' },
] as const;
export type Theme = (typeof THEMES)[number]['id'];

export interface Paper {
	version: 2;
	/** Visual style: see THEMES and styles/themes/. */
	theme: Theme;
	columnCount: 2 | 3;
	pageSize: PageSize;
	/** What to do when content is longer than one page. */
	overflow: Overflow;
	names: Name[];
	masthead: Masthead;
	lead: LeadContent;
	/** Logical columns. Blocks that don't fit on a page continue in the same column on the next page. */
	columns: Block[][];
}

// ── Constants ─────────────────────────────────────────────────

export const VARIANTS: Variant[] = ['plain', 'boxed', 'shaded'];
export const VARIANT_LABELS: Record<Variant, string> = { plain: 'Plain', boxed: 'Boxed', shaded: 'Shaded' };
export const TONES: ImageTone[] = ['colour', 'greyscale', 'sepia', 'bw'];
export const TONE_LABELS: Record<ImageTone, string> = { colour: 'Colour', greyscale: 'Greyscale', sepia: 'Sepia', bw: 'Black & white' };
/** Heights (px on the sheet) offered for an empty space. */
export const SPACE_SIZES: [number, string][] = [
	[120, 'S'],
	[200, 'M'],
	[320, 'L'],
	[480, 'XL'],
];

/**
 * Never lay out more pages than this. Anything left over goes on the last page and is cut off
 * (Quality Control says so). A page holds 10 to 15 blocks, so few papers come close.
 */
export const MAX_PAGES = 20;

/** Sheet sizes in mm. Sheets are laid out at SHEET_WIDTH px and scaled to the printable area. */
export const PAGES: Record<PageSize, { css: string; label: string; w: number; h: number }> = {
	a4: { css: 'A4', label: 'A4', w: 210, h: 297 },
	letter: { css: 'letter', label: 'Letter', w: 215.9, h: 279.4 },
};
export const PAGE_MARGIN_MM = 6;
export const SHEET_WIDTH = 900;
const mmToPx = (mm: number) => (mm * 96) / 25.4;

/** Sheet height (screen px) and the zoom that maps a sheet onto the printable area. */
export function sheetMetrics(size: PageSize) {
	const page = PAGES[size];
	const printW = mmToPx(page.w - 2 * PAGE_MARGIN_MM);
	const printH = mmToPx(page.h - 2 * PAGE_MARGIN_MM);
	return {
		sheetHeight: Math.floor(SHEET_WIDTH * (printH / printW)) - 1,
		printZoom: printW / SHEET_WIDTH,
	};
}

export const BLANK_LEAD: LeadContent = { kicker: '', headline: '', subhead: '', byline: '', body: '' };
/** The masthead after "Clear page": every text empty (the paper shows hints where they go). */
export const BLANK_MASTHEAD: Masthead = { name: '', tagline: '', issue: '', date: '', price: '' };

export type FieldKey = 'kicker' | 'title' | 'body' | 'footer';
interface FieldDef {
	key: FieldKey;
	label: string;
	multiline?: boolean;
}

/** Which fields the edit pane offers for each block type, in order. */
export const FIELDS: Record<BlockType, FieldDef[]> = {
	article: [
		{ key: 'kicker', label: 'Section' },
		{ key: 'title', label: 'Headline', multiline: true },
		{ key: 'body', label: 'Story', multiline: true },
	],
	notice: [
		{ key: 'title', label: 'Heading' },
		{ key: 'body', label: 'Text', multiline: true },
	],
	ad: [
		{ key: 'title', label: 'Business name' },
		{ key: 'body', label: 'Sales pitch', multiline: true },
		{ key: 'footer', label: 'Small print / address' },
	],
	horoscope: [{ key: 'title', label: 'Heading' }],
	forecast: [{ key: 'title', label: 'Heading' }],
	wanted: [
		{ key: 'kicker', label: 'Poster heading' },
		{ key: 'title', label: 'Name', multiline: true },
		{ key: 'body', label: 'Description', multiline: true },
		{ key: 'footer', label: 'Reward' },
	],
	image: [
		{ key: 'title', label: 'Caption', multiline: true },
		{ key: 'footer', label: 'Credit (e.g. "Engraving by ...")' },
	],
	space: [{ key: 'title', label: 'Label (optional, e.g. "Notes" or "Glue the map here")' }],
};

/** Block types made of lines (label + text), and what the two parts are called. */
export const ITEM_LABELS: Record<'horoscope' | 'forecast', [string, string]> = {
	horoscope: ['Sign', 'Prediction'],
	forecast: ['Label', 'Forecast'],
};

export const MASTHEAD_FIELDS: { key: keyof Masthead; label: string }[] = [
	{ key: 'name', label: 'Name of the paper' },
	{ key: 'tagline', label: 'Motto' },
	{ key: 'issue', label: 'Issue' },
	{ key: 'date', label: 'Date' },
	{ key: 'price', label: 'Price' },
];

export const LEAD_FIELDS: { key: keyof LeadContent; label: string; multiline?: boolean; tall?: boolean }[] = [
	{ key: 'kicker', label: 'Kicker' },
	{ key: 'headline', label: 'Headline', multiline: true },
	{ key: 'subhead', label: 'Sub-headline', multiline: true },
	{ key: 'byline', label: 'Byline' },
	{ key: 'body', label: 'Story', multiline: true, tall: true },
];

// ── Helpers ───────────────────────────────────────────────────

export const uid = () =>
	typeof crypto !== 'undefined' && 'randomUUID' in crypto
		? crypto.randomUUID()
		: Math.random().toString(36).slice(2) + Date.now().toString(36);

export function defaultPaper(): Paper {
	return {
		version: 2,
		theme: 'classic',
		columnCount: 3,
		pageSize: 'a4',
		overflow: 'pages',
		names: [{ key: 'TOWN', value: 'Waterdeep' }],
		masthead: { ...MASTHEAD_DEFAULT },
		lead: { ...BLANK_LEAD },
		columns: [[], [], []],
	};
}

/**
 * Whether two blocks (or a block and a ready-made one) count as the same: same type and same title.
 * Marks what's "In use" in the Library and the Picker, and blocks used twice in Quality Control.
 * (A block whose title was changed no longer counts.)
 */
export const sameTypeAndTitle = (a: { type: BlockType; title: string }, b: { type: BlockType; title: string }) =>
	a.type === b.type && a.title === b.title;

export function materialize(tpl: Template): Block {
	const block: Block = {
		id: uid(),
		type: tpl.type,
		variant: tpl.variant ?? (tpl.type === 'ad' || tpl.type === 'wanted' ? 'boxed' : 'plain'),
		title: tpl.title,
	};
	if (tpl.kicker !== undefined) block.kicker = tpl.kicker;
	if (tpl.body !== undefined) block.body = tpl.body;
	if (tpl.footer !== undefined) block.footer = tpl.footer;
	if (tpl.items) block.items = tpl.items.map((i) => ({ ...i }));
	if (tpl.image) block.image = { ...tpl.image };
	if (tpl.tone) block.tone = tpl.tone;
	if (tpl.height) block.height = tpl.height;
	return block;
}

/** Rough height estimate, used to balance columns. */
function estimateHeight(b: Block): number {
	const text = [b.kicker, b.title, b.body, b.footer, ...(b.items ?? []).flatMap((i) => [i.label, i.text])]
		.filter(Boolean)
		.join(' ');
	const picture = b.type === 'image' ? (b.image ? (260 * b.image.h) / b.image.w : 180) : 0;
	return 80 + text.length + picture + (b.height ?? 0);
}

export function shortestColumn(paper: Paper): number {
	const heights = paper.columns.map((col) => col.reduce((sum, b) => sum + estimateHeight(b), 0));
	return heights.indexOf(Math.min(...heights));
}

export function randomPaper(base: Paper): Paper {
	const counts: Record<BlockType, number> =
		base.columnCount === 3
			? { article: 3, notice: 2, ad: 2, horoscope: 1, forecast: 1, wanted: 1, image: 0, space: 0 }
			: { article: 3, notice: 1, ad: 2, horoscope: 1, forecast: 1, wanted: 1, image: 0, space: 0 };
	const chosen = BLOCK_TYPES.flatMap((type) =>
		shuffle(BLOCKS.filter((b) => b.type === type)).slice(0, counts[type]),
	).map(materialize);

	const columns: Block[][] = Array.from({ length: base.columnCount }, () => []);
	const heights = columns.map(() => 0);
	for (const block of chosen.sort((a, b) => estimateHeight(b) - estimateHeight(a))) {
		const i = heights.indexOf(Math.min(...heights));
		columns[i].push(block);
		heights[i] += estimateHeight(block);
	}
	return { ...base, lead: { ...pick(LEADS) }, columns: columns.map(shuffle) };
}

export function findBlock(paper: Paper, id: string | null) {
	if (!id) return null;
	for (let col = 0; col < paper.columns.length; col++) {
		const index = paper.columns[col].findIndex((b) => b.id === id);
		if (index !== -1) return { col, index, block: paper.columns[col][index] };
	}
	return null;
}

// ── Validation (for saved data and imported files) ───────────

const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
const optStr = (v: unknown) => (typeof v === 'string' ? v : undefined);
export const cleanKey = (key: string) => key.toUpperCase().replace(/[^A-Z0-9 _'-]/g, '').slice(0, 30);

export function normalizeBlock(raw: any): Block | null {
	if (!raw || typeof raw !== 'object' || !BLOCK_TYPES.includes(raw.type)) return null;
	const block: Block = {
		id: typeof raw.id === 'string' && raw.id ? raw.id : uid(), // kept, so a loaded paper is the same paper (see normalizePaper)
		type: raw.type,
		variant: VARIANTS.includes(raw.variant) ? raw.variant : 'plain',
		title: str(raw.title),
	};
	for (const key of ['kicker', 'body', 'footer'] as const) {
		const v = optStr(raw[key]);
		if (v !== undefined) block[key] = v;
	}
	if (Array.isArray(raw.items)) {
		block.items = raw.items
			.filter((i: any) => i && typeof i === 'object')
			.map((i: any): Item => ({ label: str(i.label), text: str(i.text) }));
	}
	const image = normalizeImage(raw.image);
	if (image) block.image = image;
	if (TONES.includes(raw.tone)) block.tone = raw.tone;
	if (typeof raw.height === 'number') block.height = Math.min(900, Math.max(40, raw.height));
	return block;
}

function normalizeImage(raw: any): BlockImage | null {
	if (!raw || typeof raw !== 'object' || typeof raw.src !== 'string' || !raw.src.startsWith('data:image/')) return null;
	const w = Number(raw.w);
	const h = Number(raw.h);
	return w > 0 && h > 0 ? { src: raw.src, w, h } : null;
}

export function normalizePaper(raw: any): Paper {
	const d = defaultPaper();
	if (!raw || typeof raw !== 'object') return d;
	const columnCount = raw.columnCount === 2 ? 2 : 3;
	const columns: Block[][] = (Array.isArray(raw.columns) ? raw.columns : [])
		.slice(0, 3)
		.map((col: unknown) =>
			Array.isArray(col) ? col.map((b) => normalizeBlock(b)).filter((b): b is Block => b !== null) : [],
		);
	// Two blocks with the same id (a damaged file) would confuse selection and dragging: give the second a new one.
	const seen = new Set<string>();
	for (const block of columns.flat()) {
		if (seen.has(block.id)) block.id = uid();
		seen.add(block.id);
	}
	while (columns.length < columnCount) columns.push([]);
	if (columns.length > columnCount) columns[columnCount - 1].push(...columns.splice(columnCount).flat());

	let names: Name[] = Array.isArray(raw.names)
		? raw.names
				.filter((n: any) => n && typeof n === 'object')
				.map((n: any) => ({ key: cleanKey(str(n.key)), value: str(n.value) }))
		: [{ key: 'TOWN', value: str(raw.town) }]; // v1 had a single town field
	if (!names.length) names = d.names;

	return {
		version: 2,
		theme: THEMES.some((t) => t.id === raw.theme) ? (raw.theme as Theme) : 'classic',
		columnCount,
		pageSize: raw.pageSize === 'letter' ? 'letter' : 'a4',
		overflow: raw.overflow === 'shrink' ? 'shrink' : 'pages',
		names,
		masthead: Object.fromEntries(
			Object.entries(d.masthead).map(([k, v]) => [k, str(raw.masthead?.[k], v)]),
		) as Masthead,
		lead: Object.fromEntries(Object.keys(BLANK_LEAD).map((k) => [k, str(raw.lead?.[k])])) as unknown as LeadContent,
		columns,
	};
}
