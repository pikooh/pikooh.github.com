import {
	BLANKS,
	BLOCKS,
	BLOCK_TYPES,
	LEADS,
	MASTHEAD_DEFAULT,
	TYPE_LABELS,
	type BlockContent,
	type BlockType,
	type Item,
	type LeadContent,
	type Template,
	type Variant,
} from './_templates';

// ════════════════════════════════════════════════════════════
// STATE
// The paper on screen is a pure render of `state`. All editing happens
// in the side pane, which writes into `state` and asks for a re-render.
// ════════════════════════════════════════════════════════════

interface Block extends BlockContent {
	id: string;
	type: BlockType;
	variant: Variant;
}

/** A reusable name: writing [KEY] in any text renders as its value. */
interface Name {
	key: string;
	value: string;
}

type Masthead = typeof MASTHEAD_DEFAULT;
type PageSize = 'a4' | 'letter';
type Overflow = 'pages' | 'shrink';

interface Paper {
	version: 2;
	/** Visual style. Only "classic" exists for now; see the THEMES block in _styles.css. */
	theme: string;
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

const STORAGE_KEY = 'dnd-newspaper:v1';
const VARIANTS: Variant[] = ['plain', 'boxed', 'shaded'];
const VARIANT_LABELS: Record<Variant, string> = { plain: 'Plain', boxed: 'Boxed', shaded: 'Shaded' };
const ITEM_TYPES: BlockType[] = ['horoscope', 'forecast'];

/** Sheet sizes in mm. Sheets are laid out at SHEET_WIDTH px and scaled to the printable area. */
const PAGES: Record<PageSize, { css: string; label: string; w: number; h: number }> = {
	a4: { css: 'A4', label: 'A4', w: 210, h: 297 },
	letter: { css: 'letter', label: 'Letter', w: 215.9, h: 279.4 },
};
const PAGE_MARGIN_MM = 6;
const SHEET_WIDTH = 900;
const mmToPx = (mm: number) => (mm * 96) / 25.4;

const BLANK_LEAD: LeadContent = { kicker: '', headline: '', subhead: '', byline: '', body: '' };

/** Which fields the pane offers for each block type, in order. */
type FieldKey = 'kicker' | 'title' | 'body' | 'footer';
interface FieldDef {
	key: FieldKey;
	label: string;
	multiline?: boolean;
}
const FIELDS: Record<BlockType, FieldDef[]> = {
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
};
const ITEM_LABELS: Partial<Record<BlockType, [string, string]>> = {
	horoscope: ['Sign', 'Prediction'],
	forecast: ['Label', 'Forecast'],
};

const MASTHEAD_FIELDS: [keyof Masthead, string, boolean?][] = [
	['name', 'Name of the paper'],
	['tagline', 'Motto'],
	['issue', 'Issue'],
	['date', 'Date'],
	['price', 'Price'],
];
const LEAD_FIELDS: [keyof LeadContent, string, boolean?][] = [
	['kicker', 'Kicker'],
	['headline', 'Headline', true],
	['subhead', 'Sub-headline', true],
	['byline', 'Byline'],
	['body', 'Story', true],
];

const uid = () =>
	typeof crypto !== 'undefined' && 'randomUUID' in crypto
		? crypto.randomUUID()
		: Math.random().toString(36).slice(2) + Date.now().toString(36);

const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const shuffle = <T>(arr: T[]): T[] => {
	const a = [...arr];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
};

// Assigned at boot (bottom of file), once everything is defined.
let state: Paper;
/** The block being edited in the pane; null means the front page (masthead + lead). */
let selectedId: string | null = null;

function defaultPaper(): Paper {
	return {
		version: 2,
		theme: 'classic',
		columnCount: 3,
		pageSize: 'a4',
		overflow: 'pages',
		names: [{ key: 'TOWN', value: '' }],
		masthead: { ...MASTHEAD_DEFAULT },
		lead: { ...BLANK_LEAD },
		columns: [[], [], []],
	};
}

function materialize(tpl: Template): Block {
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
	return block;
}

/** Rough height estimate, used to balance columns when generating a random paper. */
function estimateHeight(b: Block): number {
	const text = [b.kicker, b.title, b.body, b.footer, ...(b.items ?? []).flatMap((i) => [i.label, i.text])]
		.filter(Boolean)
		.join(' ');
	return 80 + text.length;
}

function randomPaper(base: Paper): Paper {
	const counts: Record<BlockType, number> =
		base.columnCount === 3
			? { article: 3, notice: 2, ad: 2, horoscope: 1, forecast: 1, wanted: 1 }
			: { article: 3, notice: 1, ad: 2, horoscope: 1, forecast: 1, wanted: 1 };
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

// ── Names ─────────────────────────────────────────────────────

const TOKEN_RE = /\[([A-Za-z0-9 _'-]{1,30})\]/g;
const cleanKey = (key: string) => key.toUpperCase().replace(/[^A-Z0-9 _'-]/g, '').slice(0, 30);

function nameMap() {
	const map = new Map<string, string>();
	for (const n of state.names) if (n.key.trim()) map.set(n.key.trim().toUpperCase(), n.value.trim());
	return map;
}

/** Tokens found during the last paper render that have no value. */
let unfilledTokens = new Set<string>();

/** Appends `text` to `node`, replacing [NAME] tokens with their values. */
function fillText(node: HTMLElement, text: string, names: Map<string, string>) {
	let last = 0;
	for (const m of text.matchAll(TOKEN_RE)) {
		node.append(text.slice(last, m.index));
		const key = m[1].toUpperCase();
		const value = names.get(key);
		if (value) {
			node.append(value);
		} else {
			unfilledTokens.add(key);
			node.append(el('span', { class: 'unfilled', title: `[${key}] is not set. Fill it in under “Names”.`, text: m[0] }));
		}
		last = m.index! + m[0].length;
	}
	node.append(text.slice(last));
	return node;
}

// ── Persistence ───────────────────────────────────────────────

const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
const optStr = (v: unknown) => (typeof v === 'string' ? v : undefined);

function normalizeBlock(raw: any): Block | null {
	if (!raw || typeof raw !== 'object' || !BLOCK_TYPES.includes(raw.type)) return null;
	const block: Block = {
		id: uid(),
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
	return block;
}

function normalizePaper(raw: any): Paper {
	const d = defaultPaper();
	if (!raw || typeof raw !== 'object') return d;
	const columnCount = raw.columnCount === 2 ? 2 : 3;
	const columns: Block[][] = (Array.isArray(raw.columns) ? raw.columns : [])
		.slice(0, 3)
		.map((col: unknown) =>
			Array.isArray(col) ? col.map(normalizeBlock).filter((b): b is Block => b !== null) : [],
		);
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
		theme: str(raw.theme, 'classic'),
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

function load(): Paper | null {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		return raw ? normalizePaper(JSON.parse(raw)) : null;
	} catch {
		return null;
	}
}

let saveTimer: number | undefined;
function save() {
	clearTimeout(saveTimer);
	saveTimer = window.setTimeout(() => {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
		} catch {
			/* storage full or disabled: nothing we can do */
		}
	}, 250);
}

// ── Undo ──────────────────────────────────────────────────────

const undoStack: string[] = [];
const undoBtn = document.querySelector<HTMLButtonElement>('#undo')!;

function pushUndo(snapshot: string) {
	undoStack.push(snapshot);
	if (undoStack.length > 100) undoStack.shift();
	undoBtn.disabled = false;
}
/** Call before any structural change so it can be undone. */
const checkpoint = () => pushUndo(JSON.stringify(state));

function undo() {
	const snapshot = undoStack.pop();
	undoBtn.disabled = undoStack.length === 0;
	if (!snapshot) return;
	// Block ids survive the round trip so the selection can stay put.
	const raw = JSON.parse(snapshot);
	state = normalizePaper(raw);
	state.columns.forEach((col, c) => col.forEach((b, i) => (b.id = raw.columns?.[c]?.[i]?.id ?? b.id)));
	if (selectedId && !findBlock(selectedId)) selectedId = null;
	renderAll();
	save();
}

// ── DOM helpers ───────────────────────────────────────────────

type Child = Node | string | null | undefined | false;
function el<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	attrs: Record<string, string> = {},
	...children: Child[]
): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	for (const [k, v] of Object.entries(attrs)) {
		if (k === 'class') node.className = v;
		else if (k === 'text') node.textContent = v;
		else node.setAttribute(k, v);
	}
	for (const c of children) if (c) node.append(c);
	return node;
}

function getPath(root: any, path: string): unknown {
	return path.split('.').reduce((o, k) => o?.[k], root);
}
function setPath(root: any, path: string, value: string) {
	const keys = path.split('.');
	const last = keys.pop()!;
	const target = keys.reduce((o, k) => o?.[k], root);
	if (target && typeof target === 'object') target[last] = value;
}

function findBlock(id: string) {
	for (let col = 0; col < state.columns.length; col++) {
		const index = state.columns[col].findIndex((b) => b.id === id);
		if (index !== -1) return { col, index, block: state.columns[col][index] };
	}
	return null;
}

// ════════════════════════════════════════════════════════════
// PAPER RENDERING + PAGINATION
// ════════════════════════════════════════════════════════════

const paperEl = document.querySelector<HTMLElement>('#paper')!;
const sheetsEl = document.querySelector<HTMLElement>('#sheets')!;
const stageEl = document.querySelector<HTMLElement>('.stage')!;
const fitStatusEl = document.querySelector<HTMLElement>('#fit-status')!;

/** Zoom applied to the sheets so they fit the stage on smaller screens. */
let stageZoom = 1;
/** Scale applied inside the sheet in "shrink to fit" mode. */
let shrinkScale = 1;

function renderBlock(b: Block, names: Map<string, string>): HTMLElement {
	const field = (key: FieldKey, tag: keyof HTMLElementTagNameMap) => {
		const value = b[key];
		return value?.trim() ? fillText(el(tag, { class: key, 'data-field': key }), value, names) : null;
	};
	const items = (b.items ?? [])
		.map((item, i) => ({ item, i }))
		.filter(({ item }) => item.label.trim() || item.text.trim());

	const isEmpty = !(['kicker', 'title', 'body', 'footer'] as const).some((k) => b[k]?.trim()) && !items.length;

	return el(
		'article',
		{
			class: `block block--${b.type} variant--${b.variant}${b.id === selectedId ? ' is-selected' : ''}`,
			'data-block-id': b.id,
		},
		isEmpty && el('p', { class: 'empty-hint', text: `Empty ${TYPE_LABELS[b.type].toLowerCase()}: click to edit` }),
		field('kicker', 'p'),
		field('title', 'h3'),
		field('body', 'p'),
		items.length > 0 &&
			el(
				'dl',
				{ class: 'items' },
				...items.map(({ item, i }) =>
					el(
						'div',
						{ class: 'item' },
						fillText(el('dt', { 'data-field': `items.${i}.label` }), item.label, names),
						fillText(el('dd', { 'data-field': `items.${i}.text` }), item.text, names),
					),
				),
			),
		field('footer', 'p'),
	);
}

function renderFrontMatter(names: Map<string, string>): HTMLElement[] {
	const m = state.masthead;
	const l = state.lead;
	const text = (tag: keyof HTMLElementTagNameMap, cls: string, path: string, value: string, hint?: string) =>
		value.trim()
			? fillText(el(tag, { class: cls, 'data-field': path }), value, names)
			: hint
				? el(tag, { class: `${cls} empty-hint`, 'data-field': path, text: hint })
				: null;

	return [
		el(
			'header',
			{ class: 'masthead' },
			el(
				'div',
				{ class: 'masthead-meta' },
				text('span', 'meta', 'masthead.issue', m.issue) ?? el('span'),
				text('span', 'meta', 'masthead.date', m.date) ?? el('span'),
				text('span', 'meta', 'masthead.price', m.price) ?? el('span'),
			),
			text('h1', 'masthead-name', 'masthead.name', m.name, 'Name of the paper'),
			text('p', 'masthead-tagline', 'masthead.tagline', m.tagline),
		),
		el(
			'section',
			{ class: 'lead' },
			text('p', 'lead-kicker', 'lead.kicker', l.kicker),
			text('h2', 'lead-headline', 'lead.headline', l.headline, 'Lead headline: click to edit'),
			text('p', 'lead-subhead', 'lead.subhead', l.subhead),
			text('p', 'lead-byline', 'lead.byline', l.byline),
			text('div', 'lead-body', 'lead.body', l.body),
		),
	];
}

function createSheet(page: number, names: Map<string, string>) {
	const columns = el('div', { class: 'columns' });
	columns.style.setProperty('--cols', String(state.columnCount));
	const inner = el(
		'div',
		{ class: 'sheet-inner' },
		...(page === 1
			? renderFrontMatter(names)
			: [
					el(
						'header',
						{ class: 'running-head' },
						fillText(el('span', { class: 'running-name', 'data-field': 'masthead.name' }), state.masthead.name, names),
						el('span', { text: `Page ${page}` }),
						fillText(el('span', { 'data-field': 'masthead.date' }), state.masthead.date, names),
					),
				]),
		columns,
	);
	const sheet = el('div', { class: 'sheet', 'data-page': String(page) }, inner);
	return { sheet, inner, columns };
}

function fillColumns(columnsEl: HTMLElement, blocks: Block[][], offsets: number[], names: Map<string, string>) {
	columnsEl.replaceChildren(
		...blocks.map((col, i) =>
			el(
				'div',
				{ class: 'column', 'data-col': String(i), 'data-offset': String(offsets[i]) },
				...col.map((b) => renderBlock(b, names)),
			),
		),
	);
}

function updateStageZoom() {
	const available = stageEl.clientWidth - parseFloat(getComputedStyle(stageEl).paddingLeft) * 2;
	stageZoom = Math.min(1, Math.max(0.3, available / SHEET_WIDTH));
	sheetsEl.style.zoom = String(stageZoom);
}

/** Lays out all blocks, flowing overflow onto further sheets (or shrinking, in shrink mode). */
function renderPaper() {
	const page = PAGES[state.pageSize];
	const printW = mmToPx(page.w - 2 * PAGE_MARGIN_MM);
	const printH = mmToPx(page.h - 2 * PAGE_MARGIN_MM);
	paperEl.dataset.theme = state.theme;
	paperEl.style.setProperty('--sheet-h', `${Math.floor(SHEET_WIDTH * (printH / printW)) - 1}px`);
	paperEl.style.setProperty('--print-zoom', String(printW / SHEET_WIDTH));
	paperEl.classList.toggle('is-shrink', state.overflow === 'shrink');
	updateStageZoom();

	const names = nameMap();
	unfilledTokens = new Set();
	sheetsEl.replaceChildren();

	let remaining = state.columns.map((c) => [...c]);
	const offsets = state.columns.map(() => 0);
	let pageNo = 1;

	while (true) {
		const { sheet, inner, columns } = createSheet(pageNo, names);
		sheetsEl.append(sheet);
		fillColumns(columns, remaining, offsets, names);

		if (state.overflow === 'shrink') {
			fitByShrinking(sheet, inner);
			break;
		}

		// Anything that crosses the bottom of this sheet moves to the same column on the next one.
		const limit = columns.getBoundingClientRect().bottom + 0.5;
		const next: Block[][] = remaining.map(() => []);
		let overflow = false;
		[...columns.children].forEach((colEl, c) => {
			const blockEls = [...colEl.children] as HTMLElement[];
			let k = blockEls.findIndex((b) => b.getBoundingClientRect().bottom > limit);
			if (k === -1) return;
			// A block taller than a whole page stays put (it gets clipped) rather than looping forever.
			if (k === 0 && pageNo > 1) k = 1;
			if (k >= blockEls.length) return;
			blockEls.slice(k).forEach((b) => b.remove());
			next[c] = remaining[c].slice(k);
			offsets[c] += k;
			overflow = true;
		});
		if (!overflow || pageNo >= 20) break;
		remaining = next;
		pageNo++;
	}

	updateStatus(pageNo);
}

function fitByShrinking(sheet: HTMLElement, inner: HTMLElement) {
	const cs = getComputedStyle(sheet);
	const contentW = SHEET_WIDTH - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
	const available = sheet.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
	const apply = (s: number) => {
		inner.style.zoom = String(s);
		inner.style.width = `${contentW / s}px`;
	};
	// Visual heights include stage zoom on both sides, so the ratio is zoom-independent.
	const ratio = () => inner.getBoundingClientRect().height / (available * stageZoom);

	let s = 1;
	apply(s);
	for (let i = 0; i < 8; i++) {
		const r = ratio();
		if (r <= 1 && (r > 0.97 || s === 1)) break;
		s = Math.max(0.35, Math.min(1, s / r));
		apply(s);
	}
	for (let i = 0; i < 12 && ratio() > 1 && s > 0.35; i++) apply((s *= 0.98));
	shrinkScale = s;
}

/** Random editions should fill exactly one page: drop whatever spilled onto page 2+. */
function trimToOnePage() {
	if (state.overflow !== 'pages') return;
	const spilled = new Set(
		[...sheetsEl.querySelectorAll<HTMLElement>('.sheet:not([data-page="1"]) [data-block-id]')].map((b) => b.dataset.blockId),
	);
	if (!spilled.size) return;
	state.columns = state.columns.map((col) => col.filter((b) => !spilled.has(b.id)));
	renderPaper();
}

function updateStatus(pages: number) {
	const label = PAGES[state.pageSize].label;
	let text: string;
	let warn = false;
	if (state.overflow === 'shrink') {
		text =
			shrinkScale < 0.995
				? `Shrunk to ${Math.round(shrinkScale * 100)}% to fit one ${label} page.`
				: `✓ Fits on one ${label} page.`;
	} else if (pages === 1) {
		text = `✓ Fits on one ${label} page.`;
	} else {
		text = `${pages} ${label} pages. Choose “Shrink to fit” to keep it on one.`;
		warn = true;
	}
	if (unfilledTokens.size) {
		text += ` Not filled in: ${[...unfilledTokens].map((t) => `[${t}]`).join(', ')}.`;
		warn = true;
	}
	fitStatusEl.textContent = text;
	fitStatusEl.classList.toggle('is-over', warn);
}

let paperFrame = 0;
function schedulePaper() {
	cancelAnimationFrame(paperFrame);
	paperFrame = requestAnimationFrame(renderPaper);
}

function renderControls() {
	document.querySelectorAll<HTMLButtonElement>('[data-cols]').forEach((b) =>
		b.setAttribute('aria-pressed', String(Number(b.dataset.cols) === state.columnCount)),
	);
	document.querySelectorAll<HTMLButtonElement>('[data-page]').forEach((b) =>
		b.setAttribute('aria-pressed', String(b.dataset.page === state.pageSize)),
	);
	document.querySelectorAll<HTMLButtonElement>('[data-overflow]').forEach((b) =>
		b.setAttribute('aria-pressed', String(b.dataset.overflow === state.overflow)),
	);
	document.querySelector('#page-size')!.textContent =
		`@page { size: ${PAGES[state.pageSize].css}; margin: ${PAGE_MARGIN_MM}mm; }`;
}

function renderAll() {
	renderControls();
	renderNames();
	renderPaper();
	renderPane();
}

window.addEventListener('resize', schedulePaper);
document.fonts?.ready.then(schedulePaper);

// ════════════════════════════════════════════════════════════
// EDIT PANE (right)
// ════════════════════════════════════════════════════════════

const paneEl = document.querySelector<HTMLElement>('#pane')!;

function autosize(t: HTMLTextAreaElement) {
	t.style.height = 'auto';
	t.style.height = `${t.scrollHeight + 2}px`;
}

function paneField(path: string, label: string, value: string, multiline = false, extra: Record<string, string> = {}) {
	const id = `f-${path.replace(/\./g, '-')}`;
	const input = multiline
		? el('textarea', { id, 'data-path': path, rows: '1', ...extra })
		: el('input', { id, 'data-path': path, type: 'text', autocomplete: 'off', ...extra });
	input.value = value;
	return el('div', { class: 'pane-field' }, el('label', { for: id, text: label }), input);
}

function nameChips() {
	const keys = state.names.map((n) => n.key.trim()).filter(Boolean);
	return el(
		'div',
		{ class: 'name-chips' },
		el('span', { class: 'name-chips-label', text: 'Insert name:' }),
		...keys.map((k) =>
			el('button', { type: 'button', class: 'chip', 'data-pane-action': 'insert-name', 'data-key': k, text: `[${k}]` }),
		),
		!keys.length && el('span', { class: 'muted', text: 'add names in the left panel' }),
	);
}

function renderPane() {
	const found = selectedId ? findBlock(selectedId) : null;
	if (!found) {
		selectedId = null;
		paneEl.replaceChildren(
			el(
				'header',
				{ class: 'pane-header' },
				el('div', {}, el('span', { class: 'pane-kicker', text: 'Editing' }), el('h2', { text: 'Front page' })),
			),
			el('p', { class: 'muted', text: 'Click any block on the paper to edit it here. Pick a lead story from the library to replace this one.' }),
			nameChips(),
			el('h3', { text: 'Masthead' }),
			...MASTHEAD_FIELDS.map(([k, label, ml]) => paneField(`masthead.${k}`, label, state.masthead[k], ml)),
			el('h3', { text: 'Lead story' }),
			...LEAD_FIELDS.map(([k, label, ml]) =>
				paneField(`lead.${k}`, label, state.lead[k], ml, k === 'body' ? { class: 'tall' } : {}),
			),
		);
	} else {
		const { block } = found;
		const [itemLabel, itemText] = ITEM_LABELS[block.type] ?? ['Label', 'Text'];
		paneEl.replaceChildren(
			el(
				'header',
				{ class: 'pane-header' },
				el('div', {}, el('span', { class: 'pane-kicker', text: 'Editing' }), el('h2', { text: TYPE_LABELS[block.type] })),
				el('button', { type: 'button', class: 'icon', 'data-pane-action': 'close', title: 'Back to front page (Esc)', 'aria-label': 'Close', text: '✕' }),
			),
			el(
				'div',
				{ class: 'pane-actions' },
				el('button', { type: 'button', 'data-pane-action': 'duplicate', text: '⧉ Duplicate' }),
				el('button', { type: 'button', class: 'danger', 'data-pane-action': 'delete', text: '🗑 Remove' }),
			),
			el(
				'div',
				{ class: 'pane-field' },
				el('span', { class: 'label', text: 'Frame' }),
				el(
					'div',
					{ class: 'segmented', role: 'group', 'aria-label': 'Frame' },
					...VARIANTS.map((v) =>
						el('button', {
							type: 'button',
							'data-pane-action': 'variant',
							'data-variant': v,
							'aria-pressed': String(block.variant === v),
							text: VARIANT_LABELS[v],
						}),
					),
				),
			),
			nameChips(),
			...FIELDS[block.type].map((f) => paneField(f.key, f.label, block[f.key] ?? '', f.multiline)),
			block.items !== undefined || ITEM_TYPES.includes(block.type)
				? el(
						'div',
						{ class: 'pane-items' },
						el('span', { class: 'label', text: 'Lines' }),
						...(block.items ?? []).map((item, i, all) =>
							el(
								'div',
								{ class: 'pane-item' },
								el(
									'div',
									{ class: 'pane-item-fields' },
									paneField(`items.${i}.label`, itemLabel, item.label),
									paneField(`items.${i}.text`, itemText, item.text, true),
								),
								el(
									'div',
									{ class: 'pane-item-tools' },
									el('button', { type: 'button', class: 'icon', 'data-pane-action': 'item-up', 'data-index': String(i), title: 'Move up', 'aria-label': 'Move up', text: '↑', ...(i === 0 ? { disabled: '' } : {}) }),
									el('button', { type: 'button', class: 'icon', 'data-pane-action': 'item-down', 'data-index': String(i), title: 'Move down', 'aria-label': 'Move down', text: '↓', ...(i === all.length - 1 ? { disabled: '' } : {}) }),
									el('button', { type: 'button', class: 'icon danger', 'data-pane-action': 'item-remove', 'data-index': String(i), title: 'Remove line', 'aria-label': 'Remove line', text: '✕' }),
								),
							),
						),
						el('button', { type: 'button', class: 'add', 'data-pane-action': 'add-item', text: '+ Add line' }),
					)
				: null,
			el('p', { class: 'muted small', text: 'Tip: drag the block on the paper to move it. Del removes it, Esc goes back to the front page.' }),
		);
	}
	paneEl.querySelectorAll('textarea').forEach(autosize);
}

function select(id: string | null, focusPath?: string) {
	selectedId = id;
	sheetsEl.querySelectorAll('.block.is-selected').forEach((n) => n.classList.remove('is-selected'));
	if (id) sheetsEl.querySelectorAll(`[data-block-id="${id}"]`).forEach((n) => n.classList.add('is-selected'));
	renderPane();
	if (focusPath) {
		const input = paneEl.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-path="${focusPath}"]`);
		if (input) {
			input.focus({ preventScroll: true });
			input.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
			input.setSelectionRange(input.value.length, input.value.length);
		}
	}
}

function paneRoot(): object | null {
	if (!selectedId) return state;
	return findBlock(selectedId)?.block ?? null;
}

paneEl.addEventListener('input', (e) => {
	const input = e.target as HTMLInputElement | HTMLTextAreaElement;
	const path = input.dataset.path;
	if (!path) return;
	const root = paneRoot();
	if (root) setPath(root, path, input.value);
	if (input instanceof HTMLTextAreaElement) autosize(input);
	schedulePaper();
	save();
});

/** The last text field focused in the pane, for "insert name". */
let lastField: HTMLInputElement | HTMLTextAreaElement | null = null;

paneEl.addEventListener('pointerdown', (e) => {
	// Keep focus (and the caret) in the text field when clicking a name chip.
	if ((e.target as HTMLElement).closest('[data-pane-action="insert-name"]')) e.preventDefault();
});

paneEl.addEventListener('click', (e) => {
	const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-pane-action]');
	if (!btn) return;
	const action = btn.dataset.paneAction;

	if (action === 'insert-name') {
		const field = lastField?.isConnected ? lastField : paneEl.querySelector<HTMLInputElement | HTMLTextAreaElement>('[data-path]');
		if (!field) return;
		field.focus();
		field.setRangeText(`[${btn.dataset.key}]`, field.selectionStart ?? field.value.length, field.selectionEnd ?? field.value.length, 'end');
		field.dispatchEvent(new Event('input', { bubbles: true }));
		return;
	}
	if (action === 'close') return select(null);

	const found = selectedId ? findBlock(selectedId) : null;
	if (!found) return;
	const { block, col, index } = found;
	const i = Number(btn.dataset.index);

	checkpoint();
	switch (action) {
		case 'delete':
			deleteBlock(block.id);
			return;
		case 'duplicate': {
			const copy = normalizeBlock(structuredClone(block))!;
			copy.variant = block.variant;
			state.columns[col].splice(index + 1, 0, copy);
			selectedId = copy.id;
			toast('Duplicated. You are now editing the copy.');
			break;
		}
		case 'variant':
			block.variant = btn.dataset.variant as Variant;
			break;
		case 'add-item':
			(block.items ??= []).push({ label: '', text: '' });
			break;
		case 'item-remove':
			block.items?.splice(i, 1);
			break;
		case 'item-up':
		case 'item-down': {
			const j = action === 'item-up' ? i - 1 : i + 1;
			const items = block.items;
			if (!items || j < 0 || j >= items.length) return;
			[items[i], items[j]] = [items[j], items[i]];
			break;
		}
	}
	renderPaper();
	renderPane();
	save();
	if (action === 'add-item') {
		paneEl.querySelector<HTMLInputElement>(`[data-path="items.${block.items!.length - 1}.label"]`)?.focus();
	}
});

function deleteBlock(id: string) {
	const found = findBlock(id);
	if (!found) return;
	state.columns[found.col].splice(found.index, 1);
	if (selectedId === id) selectedId = null;
	renderPaper();
	renderPane();
	save();
	toast(`${TYPE_LABELS[found.block.type]} removed.`, true);
}

// Each focus session on a text field becomes one undo step.
let focusSnapshot: string | null = null;
document.addEventListener('focusin', (e) => {
	const t = e.target as HTMLElement;
	if (t.matches('#pane [data-path], #names input')) {
		focusSnapshot = JSON.stringify(state);
		if (t.closest('#pane')) lastField = t as HTMLInputElement | HTMLTextAreaElement;
	}
});
document.addEventListener('focusout', (e) => {
	if (!(e.target as HTMLElement).matches('#pane [data-path], #names input')) return;
	if (focusSnapshot && focusSnapshot !== JSON.stringify(state)) pushUndo(focusSnapshot);
	focusSnapshot = null;
});

// ════════════════════════════════════════════════════════════
// NAMES (left sidebar)
// ════════════════════════════════════════════════════════════

const namesEl = document.querySelector<HTMLElement>('#names')!;

function renderNames() {
	namesEl.replaceChildren(
		...state.names.map((n, i) =>
			el(
				'div',
				{ class: 'name-row' },
				el('span', { class: 'bracket', text: '[' }),
				Object.assign(el('input', { type: 'text', class: 'name-key', 'data-name': String(i), 'data-part': 'key', 'aria-label': 'Placeholder', placeholder: 'NAME', autocomplete: 'off' }), { value: n.key }),
				el('span', { class: 'bracket', text: ']' }),
				Object.assign(el('input', { type: 'text', class: 'name-value', 'data-name': String(i), 'data-part': 'value', 'aria-label': `Value for [${n.key}]`, placeholder: 'value', autocomplete: 'off' }), { value: n.value }),
				el('button', { type: 'button', class: 'icon', 'data-name-remove': String(i), title: 'Remove name', 'aria-label': 'Remove name', text: '✕' }),
			),
		),
	);
}

namesEl.addEventListener('input', (e) => {
	const input = e.target as HTMLInputElement;
	const n = state.names[Number(input.dataset.name)];
	if (!n) return;
	if (input.dataset.part === 'key') {
		const pos = input.selectionStart;
		input.value = cleanKey(input.value);
		input.setSelectionRange(pos, pos);
		n.key = input.value;
	} else {
		n.value = input.value;
	}
	schedulePaper();
	save();
});
// Chips in the pane follow name changes once a key is done being typed.
namesEl.addEventListener('change', () => {
	const chips = paneEl.querySelector('.name-chips');
	chips?.replaceWith(nameChips());
});
namesEl.addEventListener('click', (e) => {
	const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-name-remove]');
	if (!btn) return;
	checkpoint();
	state.names.splice(Number(btn.dataset.nameRemove), 1);
	renderNames();
	renderPaper();
	renderPane();
	save();
});
document.querySelector('#add-name')!.addEventListener('click', () => {
	checkpoint();
	state.names.push({ key: '', value: '' });
	renderNames();
	namesEl.querySelector<HTMLInputElement>('.name-row:last-child .name-key')?.focus();
	save();
});

// ════════════════════════════════════════════════════════════
// TOAST
// ════════════════════════════════════════════════════════════

const toastEl = document.querySelector<HTMLElement>('#toast')!;
let toastTimer: number | undefined;
function toast(message: string, offerUndo = false) {
	clearTimeout(toastTimer);
	toastEl.replaceChildren(el('span', { text: message }));
	if (offerUndo) {
		const btn = el('button', { type: 'button', text: 'Undo' });
		btn.addEventListener('click', () => {
			undo();
			toastEl.hidden = true;
		});
		toastEl.append(btn);
	}
	toastEl.hidden = false;
	toastTimer = window.setTimeout(() => (toastEl.hidden = true), 5000);
}

function flash(id: string) {
	const node = sheetsEl.querySelector<HTMLElement>(`[data-block-id="${id}"]`);
	if (!node) return;
	node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
	node.classList.add('is-new');
	setTimeout(() => node.classList.remove('is-new'), 1200);
}

// ════════════════════════════════════════════════════════════
// CLICK TO SELECT, DRAG TO MOVE
// (pointer events: works with mouse, pen and touch)
// ════════════════════════════════════════════════════════════

interface Drag {
	pointerId: number;
	startX: number;
	startY: number;
	x: number;
	y: number;
	offsetX: number;
	offsetY: number;
	started: boolean;
	blockId?: string;
	template?: Template;
	sourceEl?: HTMLElement;
	ghost?: HTMLElement;
	placeholder?: HTMLElement;
	raf?: number;
}

let drag: Drag | null = null;
let suppressClick = false;

function beginPointer(e: PointerEvent, opts: { blockId?: string; template?: Template }) {
	if (e.button !== 0 || drag) return;
	if (e.pointerType === 'mouse') e.preventDefault(); // no text selection while dragging
	drag = {
		pointerId: e.pointerId,
		startX: e.clientX,
		startY: e.clientY,
		x: e.clientX,
		y: e.clientY,
		offsetX: 0,
		offsetY: 0,
		started: false,
		...opts,
	};
	window.addEventListener('pointermove', onPointerMove);
	window.addEventListener('pointerup', onPointerUp);
	window.addEventListener('pointercancel', endDrag);
}

function startDrag(d: Drag) {
	d.started = true;
	document.body.classList.add('is-dragging');

	let ghost: HTMLElement;
	let height: number;
	if (d.blockId) {
		const blockEl = sheetsEl.querySelector<HTMLElement>(`[data-block-id="${d.blockId}"]`)!;
		const r = blockEl.getBoundingClientRect();
		ghost = blockEl.cloneNode(true) as HTMLElement;
		ghost.style.width = `${r.width / stageZoom}px`;
		d.offsetX = d.startX - r.left;
		d.offsetY = d.startY - r.top;
		height = r.height / stageZoom;
		d.sourceEl = blockEl;
	} else {
		ghost = renderBlock(materialize(d.template!), nameMap());
		const width = sheetsEl.querySelector('.column')?.getBoundingClientRect().width ?? 260 * stageZoom;
		ghost.style.width = `${width / stageZoom}px`;
		d.offsetX = 24;
		d.offsetY = 16;
		height = 90;
	}
	ghost.classList.add('drag-ghost');
	ghost.classList.remove('is-selected');
	ghost.removeAttribute('data-block-id');
	ghost.style.zoom = String(stageZoom);
	paperEl.append(ghost); // inside the paper so it inherits the theme
	d.ghost = ghost;

	d.placeholder = el('div', { class: 'drop-placeholder' });
	d.placeholder.style.height = `${Math.min(height, 240)}px`;
	if (d.sourceEl) {
		d.sourceEl.before(d.placeholder);
		d.sourceEl.classList.add('is-drag-source');
	}

	const tick = () => {
		if (!drag?.started) return;
		const edge = 70;
		const dy =
			drag.y < edge ? -(edge - drag.y) / 3 : drag.y > innerHeight - edge ? (drag.y - (innerHeight - edge)) / 3 : 0;
		if (dy) {
			window.scrollBy(0, dy);
			updatePlaceholder(drag);
		}
		drag.raf = requestAnimationFrame(tick);
	};
	d.raf = requestAnimationFrame(tick);
}

function onPointerMove(e: PointerEvent) {
	const d = drag;
	if (!d || e.pointerId !== d.pointerId) return;
	d.x = e.clientX;
	d.y = e.clientY;
	if (!d.started) {
		if (Math.hypot(d.x - d.startX, d.y - d.startY) < 6) return;
		startDrag(d);
	}
	// The ghost is zoomed, so its translate is in zoomed units.
	d.ghost!.style.transform = `translate(${(d.x - d.offsetX) / stageZoom}px, ${(d.y - d.offsetY) / stageZoom}px) rotate(1.5deg)`;
	updatePlaceholder(d);
}

function updatePlaceholder(d: Drag) {
	const ph = d.placeholder!;
	const cols = [...sheetsEl.querySelectorAll<HTMLElement>('.column')];
	const distance = (c: HTMLElement) => {
		const r = c.getBoundingClientRect();
		const dx = d.x < r.left ? r.left - d.x : d.x > r.right ? d.x - r.right : 0;
		const dy = d.y < r.top ? r.top - d.y : d.y > r.bottom ? d.y - r.bottom : 0;
		return Math.hypot(dx, dy);
	};
	const col = cols.reduce<HTMLElement | null>((best, c) => (!best || distance(c) < distance(best) ? c : best), null);
	if (!col || distance(col) > 120) {
		ph.remove();
		return;
	}
	const blocks = [...col.children].filter(
		(n): n is HTMLElement => n.classList.contains('block') && !n.classList.contains('is-drag-source'),
	);
	const before = blocks.find((b) => {
		const r = b.getBoundingClientRect();
		return d.y < r.top + r.height / 2;
	});
	if (before) {
		if (ph.nextElementSibling !== before) col.insertBefore(ph, before);
	} else if (col.lastElementChild !== ph) {
		col.append(ph);
	}
}

function endDrag() {
	window.removeEventListener('pointermove', onPointerMove);
	window.removeEventListener('pointerup', onPointerUp);
	window.removeEventListener('pointercancel', endDrag);
	if (!drag) return;
	if (drag.raf) cancelAnimationFrame(drag.raf);
	drag.ghost?.remove();
	drag.placeholder?.remove();
	drag.sourceEl?.classList.remove('is-drag-source');
	document.body.classList.remove('is-dragging');
	if (drag.started) {
		suppressClick = true;
		setTimeout(() => (suppressClick = false));
	}
	drag = null;
}

function onPointerUp(e: PointerEvent) {
	const d = drag;
	if (!d || e.pointerId !== d.pointerId) return;
	const ph = d.placeholder;
	if (!d.started || !ph?.isConnected) return endDrag();

	const colEl = ph.parentElement as HTMLElement;
	const col = Number(colEl.dataset.col);
	// Position within the logical column = blocks on earlier pages + blocks above on this page,
	// both counted *before* the dragged block is removed (it's still in the DOM, just hidden).
	let index = Number(colEl.dataset.offset);
	for (let n = ph.previousElementSibling; n; n = n.previousElementSibling) {
		if (n.classList.contains('block')) index++;
	}
	endDrag();

	checkpoint();
	let block: Block;
	if (d.blockId) {
		const found = findBlock(d.blockId);
		if (!found) return;
		state.columns[found.col].splice(found.index, 1);
		// Removing from earlier in the same column shifts the target up by one.
		if (found.col === col && found.index < index) index--;
		block = found.block;
	} else {
		block = materialize(d.template!);
		selectedId = block.id;
	}
	state.columns[col].splice(index, 0, block);
	renderPaper();
	if (!d.blockId) {
		renderPane();
		flash(block.id);
	}
	save();
}

sheetsEl.addEventListener('pointerdown', (e) => {
	const blockEl = (e.target as HTMLElement).closest<HTMLElement>('[data-block-id]');
	if (blockEl) beginPointer(e, { blockId: blockEl.dataset.blockId });
});

paperEl.addEventListener('click', (e) => {
	if (suppressClick) return;
	const target = e.target as HTMLElement;
	const blockEl = target.closest<HTMLElement>('[data-block-id]');
	const path = target.closest<HTMLElement>('[data-field]')?.dataset.field;
	if (blockEl) return select(blockEl.dataset.blockId!, path ?? FIELDS[findBlock(blockEl.dataset.blockId!)!.block.type][0].key);
	if (path?.startsWith('masthead.') || path?.startsWith('lead.')) return select(null, path);
	if (target.closest('.sheet')) select(null);
});

document.addEventListener('keydown', (e) => {
	if (e.key === 'Escape' && drag) return endDrag();
	const inField = (e.target as HTMLElement).closest?.('input, textarea, [contenteditable]');
	if (e.key === 'Escape' && selectedId) {
		(document.activeElement as HTMLElement | null)?.blur?.();
		return select(null);
	}
	if (inField) return;
	if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
		e.preventDefault();
		undo();
	} else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
		e.preventDefault();
		checkpoint();
		deleteBlock(selectedId);
	}
});

// ════════════════════════════════════════════════════════════
// LIBRARY (left sidebar)
// ════════════════════════════════════════════════════════════

const filterEl = document.querySelector<HTMLElement>('#lib-filter')!;
const blanksEl = document.querySelector<HTMLElement>('#lib-blanks')!;
const cardsEl = document.querySelector<HTMLElement>('#lib-cards')!;
type Filter = 'all' | 'lead' | BlockType;
let filter: Filter = 'all';

const FILTERS: [Filter, string][] = [
	['all', 'All'],
	['lead', 'Lead stories'],
	...BLOCK_TYPES.map((t): [Filter, string] => [t, TYPE_LABELS[t] + 's']),
];

function snippet(text = '', max = 90) {
	return text.length > max ? text.slice(0, max).trimEnd() + '…' : text;
}

function renderLibrary() {
	filterEl.replaceChildren(
		...FILTERS.map(([key, label]) =>
			el('button', { type: 'button', class: 'chip', 'data-filter': key, 'aria-pressed': String(filter === key), text: label }),
		),
	);
	blanksEl.replaceChildren(
		el('span', { class: 'blanks-label', text: 'New blank:' }),
		...BLOCK_TYPES.map((t) =>
			el('button', { type: 'button', class: 'blank', 'data-blank': t, title: `Drag or click to add an empty ${TYPE_LABELS[t].toLowerCase()}`, text: TYPE_LABELS[t] }),
		),
	);
	const leadCards =
		filter === 'all' || filter === 'lead'
			? LEADS.map((l, i) =>
					el(
						'button',
						{ type: 'button', class: 'card card--lead', 'data-lead': String(i), title: 'Click to use as the front-page story' },
						el('span', { class: 'card-type', text: 'Lead story' }),
						el('strong', { text: l.headline }),
						el('span', { class: 'card-snippet', text: snippet(l.subhead) }),
					),
				)
			: [];
	const blockCards = BLOCKS.map((b, i) => [b, i] as const)
		.filter(([b]) => filter === 'all' || filter === b.type)
		.map(([b, i]) =>
			el(
				'button',
				{ type: 'button', class: `card card--${b.type}`, 'data-tpl': String(i), title: 'Drag onto the page, or click to add' },
				el('span', { class: 'card-type', text: TYPE_LABELS[b.type] }),
				el('strong', { text: b.title }),
				el('span', { class: 'card-snippet', text: snippet(b.body ?? b.items?.map((i) => i.label).join(' · ')) }),
			),
		);
	cardsEl.replaceChildren(...leadCards, ...blockCards);
}

function libraryTemplate(target: HTMLElement): Template | null {
	const card = target.closest<HTMLElement>('[data-tpl], [data-blank]');
	if (!card) return null;
	return card.dataset.tpl !== undefined ? BLOCKS[Number(card.dataset.tpl)] : BLANKS[card.dataset.blank as BlockType];
}

/** Adds to the logical column with the least content, and opens it in the pane. */
function addToShortestColumn(tpl: Template) {
	checkpoint();
	const heights = state.columns.map((col) => col.reduce((sum, b) => sum + estimateHeight(b), 0));
	const col = heights.indexOf(Math.min(...heights));
	const block = materialize(tpl);
	state.columns[col].push(block);
	selectedId = block.id;
	renderPaper();
	renderPane();
	save();
	flash(block.id);
	if (!tpl.title) paneEl.querySelector<HTMLElement>('[data-path]')?.focus();
}

const sidebar = document.querySelector<HTMLElement>('.sidebar')!;
// On touch, cards use `touch-action: pan-y`: vertical swipes scroll the sidebar, sideways swipes drag.
sidebar.addEventListener('pointerdown', (e) => {
	const tpl = libraryTemplate(e.target as HTMLElement);
	if (tpl) beginPointer(e, { template: tpl });
});

sidebar.addEventListener('click', (e) => {
	if (suppressClick) return;
	const target = e.target as HTMLElement;

	const chip = target.closest<HTMLElement>('[data-filter]');
	if (chip) {
		filter = chip.dataset.filter as Filter;
		renderLibrary();
		return;
	}
	const leadCard = target.closest<HTMLElement>('[data-lead]');
	if (leadCard) {
		checkpoint();
		state.lead = { ...LEADS[Number(leadCard.dataset.lead)] };
		selectedId = null;
		renderPaper();
		renderPane();
		save();
		sheetsEl.querySelector('.lead')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
		toast('Lead story replaced.', true);
		return;
	}
	const tpl = libraryTemplate(target);
	if (tpl) addToShortestColumn(tpl);
});

// ════════════════════════════════════════════════════════════
// PAGE CONTROLS
// ════════════════════════════════════════════════════════════

const importInput = document.querySelector<HTMLInputElement>('#import-file')!;

function setColumnCount(n: 2 | 3) {
	if (n === state.columnCount) return;
	checkpoint();
	if (n < state.columns.length) state.columns[n - 1].push(...state.columns.splice(n).flat());
	while (state.columns.length < n) state.columns.push([]);
	state.columnCount = n;
	renderControls();
	renderPaper();
	save();
}

function download(filename: string, text: string) {
	const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
	const a = el('a', { href: url, download: filename });
	document.body.append(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.querySelector('.controls')!.addEventListener('click', (e) => {
	const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
	if (!btn) return;
	if (btn.dataset.cols) return setColumnCount(Number(btn.dataset.cols) as 2 | 3);
	if (btn.dataset.page || btn.dataset.overflow) {
		if (btn.dataset.page) state.pageSize = btn.dataset.page === 'letter' ? 'letter' : 'a4';
		if (btn.dataset.overflow) state.overflow = btn.dataset.overflow === 'shrink' ? 'shrink' : 'pages';
		renderControls();
		renderPaper();
		return save();
	}

	switch (btn.id) {
		case 'random':
			checkpoint();
			state = randomPaper(state);
			selectedId = null;
			renderAll();
			trimToOnePage();
			save();
			toast('Fresh edition printed!', true);
			break;
		case 'undo':
			undo();
			break;
		case 'clear':
			checkpoint();
			state.lead = { ...BLANK_LEAD };
			state.columns = state.columns.map(() => []);
			selectedId = null;
			renderAll();
			save();
			toast('Page cleared.', true);
			break;
		case 'print':
			window.print();
			break;
		case 'export': {
			const name =
				state.masthead.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'newspaper';
			download(`${name}.json`, JSON.stringify(state, null, 2));
			break;
		}
		case 'import':
			importInput.click();
			break;
	}
});

importInput.addEventListener('change', async () => {
	const file = importInput.files?.[0];
	importInput.value = '';
	if (!file) return;
	try {
		const next = normalizePaper(JSON.parse(await file.text()));
		checkpoint();
		state = next;
		selectedId = null;
		renderAll();
		save();
		toast(`Loaded “${file.name}”.`, true);
	} catch {
		toast('Couldn’t read that file. Is it a newspaper export (.json)?');
	}
});

// ── Boot ──────────────────────────────────────────────────────

const saved = load();
state = saved ?? randomPaper(defaultPaper());
renderAll();
renderLibrary();
if (!saved) document.fonts.ready.then(() => (renderPaper(), trimToOnePage(), save()));
save();
