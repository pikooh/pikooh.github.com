// Every change to the paper goes through this reducer, which also keeps the undo history.

import { current, produce } from 'immer';
import {
	BLANK_LEAD,
	BLANK_MASTHEAD,
	findBlock,
	materialize,
	normalizeBlock,
	shortestColumn,
	type Block,
	type BlockImage,
	type ImageTone,
	type LeadContent,
	type Masthead,
	type Overflow,
	type PageSize,
	type Paper,
	type Template,
	type Theme,
	type Variant,
} from './model';

interface History {
	present: Paper;
	past: Paper[];
	/**
	 * While a text field has focus: the paper as it was when focus arrived. Typing doesn't record undo
	 * steps keystroke by keystroke; everything typed since then becomes one step, filed when focus leaves
	 * or just before any other change is recorded (so steps always stay in order).
	 */
	typingFrom: Paper | null;
}

export type Action =
	/** Replace the whole paper (Randomize). */
	| { type: 'replace'; paper: Paper }
	/** Switch to another paper (another edition): starts a fresh undo history. */
	| { type: 'load'; paper: Paper }
	/** Change one text value. `blockId` null means a front-page path like "lead.headline". No history entry
	 *  of its own: typing is grouped per focus session (see `typingFrom` and useEditSession). */
	| { type: 'setText'; blockId: string | null; path: string; value: string }
	| { type: 'startTyping' }
	| { type: 'stopTyping' }
	| { type: 'undo' }
	| { type: 'setSetting'; columnCount?: 2 | 3; pageSize?: PageSize; overflow?: Overflow; theme?: Theme }
	| { type: 'setLead'; lead: LeadContent }
	| { type: 'setMasthead'; masthead: Partial<Masthead> }
	| { type: 'clear' }
	/** Insert a block. Without `col` it goes to the end of the emptiest column. */
	| { type: 'addBlock'; block: Block; col?: number; index?: number }
	/** Move a block. `index` counts the block itself if it's above the target (i.e. before removal). */
	| { type: 'moveBlock'; id: string; col: number; index: number }
	| { type: 'nudgeBlock'; id: string; dir: 'up' | 'down' | 'left' | 'right' }
	| { type: 'removeBlocks'; ids: string[]; history?: boolean }
	| { type: 'duplicateBlock'; id: string; newId: string }
	| { type: 'setVariant'; id: string; variant: Variant }
	/** Swap a block's content for a template's, keeping its place and frame. */
	| { type: 'replaceContent'; id: string; template: Template }
	/** Image blocks: set or remove (null) the picture, or change how it's printed. */
	| { type: 'setImage'; id: string; image?: BlockImage | null; tone?: ImageTone }
	/** Empty space: change its height. */
	| { type: 'setHeight'; id: string; height: number }
	| { type: 'addItem'; id: string }
	| { type: 'removeItem'; id: string; index: number }
	| { type: 'moveItem'; id: string; index: number; dir: -1 | 1 }
	| { type: 'setName'; index: number; part: 'key' | 'value'; value: string }
	/** Adds a name to the list, empty or with `key` (e.g. one used in the text but missing from the list). */
	| { type: 'addName'; key?: string }
	| { type: 'removeName'; index: number };

const MAX_HISTORY = 100;

/**
 * Makes a changed copy of the paper: `mutate` changes a draft (Immer), and only the parts it touches
 * are copied. Everything else (other blocks, images) stays the very same object, which keeps undo
 * history small and lets the page redraw only what changed.
 */
function edit(h: History, mutate: (p: Paper) => void, history = true): History {
	const next = produce(h.present, (draft) => {
		mutate(draft);
	});
	if (next === h.present) return h; // nothing changed
	return history ? record(h, next) : { ...h, present: next };
}

const push = (past: Paper[], paper: Paper) => [...past.slice(-MAX_HISTORY + 1), paper];

/** Files what was typed since the field got focus as its own undo step. */
function settle(h: History): History {
	if (!h.typingFrom || h.typingFrom === h.present) return h;
	return { ...h, past: push(h.past, h.typingFrom), typingFrom: h.present };
}

/** Makes `next` the current paper, with the current one as an undo step. */
function record(h: History, next: Paper): History {
	const s = settle(h);
	return { present: next, past: push(s.past, s.present), typingFrom: s.typingFrom ? next : null };
}

export const canUndo = (h: History) => h.past.length > 0 || (!!h.typingFrom && h.typingFrom !== h.present);

function setPath(root: any, path: string, value: string) {
	const keys = path.split('.');
	const last = keys.pop()!;
	const target = keys.reduce((o, k) => o?.[k], root);
	if (target && typeof target === 'object') target[last] = value;
}

export function reducer(h: History, action: Action): History {
	switch (action.type) {
		case 'load':
			return { present: action.paper, past: [], typingFrom: null };

		case 'replace':
			return record(h, action.paper);

		case 'setText':
			return edit(
				h,
				(p) => {
					const root = action.blockId ? findBlock(p, action.blockId)?.block : p;
					if (root) setPath(root, action.path, action.value);
				},
				false,
			);

		case 'startTyping':
			return { ...settle(h), typingFrom: h.present };

		case 'stopTyping':
			return { ...settle(h), typingFrom: null };

		case 'setMasthead':
			return edit(h, (p) => Object.assign(p.masthead, action.masthead));

		case 'replaceContent':
			return edit(h, (p) => {
				const found = findBlock(p, action.id);
				if (!found) return;
				const fresh = materialize(action.template);
				p.columns[found.col][found.index] = { ...fresh, id: found.block.id, variant: found.block.variant };
			});

		case 'setImage':
			return edit(h, (p) => {
				const block = findBlock(p, action.id)?.block;
				if (!block) return;
				if (action.image === null) delete block.image;
				else if (action.image) block.image = action.image;
				if (action.tone) block.tone = action.tone;
			});

		case 'setHeight':
			return edit(h, (p) => {
				const block = findBlock(p, action.id)?.block;
				if (block) block.height = action.height;
			});

		case 'undo': {
			const s = settle(h);
			const previous = s.past.at(-1);
			return previous ? { present: previous, past: s.past.slice(0, -1), typingFrom: s.typingFrom ? previous : null } : s;
		}

		case 'setSetting':
			return edit(h, (p) => {
				if (action.theme) p.theme = action.theme;
				if (action.pageSize) p.pageSize = action.pageSize;
				if (action.overflow) p.overflow = action.overflow;
				const n = action.columnCount;
				if (n && n !== p.columnCount) {
					if (n < p.columns.length) p.columns[n - 1].push(...p.columns.splice(n).flat());
					while (p.columns.length < n) p.columns.push([]);
					p.columnCount = n;
				}
			});

		case 'setLead':
			return edit(h, (p) => void (p.lead = { ...action.lead }));

		case 'clear':
			return edit(h, (p) => {
				p.masthead = { ...BLANK_MASTHEAD };
				p.lead = { ...BLANK_LEAD };
				p.columns = p.columns.map(() => []);
			});

		case 'addBlock':
			return edit(h, (p) => {
				const col = action.col ?? shortestColumn(p);
				p.columns[col].splice(action.index ?? p.columns[col].length, 0, action.block);
			});

		case 'moveBlock': {
			const found = findBlock(h.present, action.id);
			if (!found) return h;
			let index = action.index;
			if (found.col === action.col && found.index < index) index--;
			if (found.col === action.col && found.index === index) return h; // dropped where it was
			return edit(h, (p) => {
				const [block] = p.columns[found.col].splice(found.index, 1);
				p.columns[action.col].splice(index, 0, block);
			});
		}

		case 'nudgeBlock': {
			const found = findBlock(h.present, action.id);
			if (!found) return h;
			const { col, index } = found;
			const { dir } = action;
			const target =
				dir === 'up' ? { col, index: index - 1 }
				: dir === 'down' ? { col, index: index + 1 }
				: { col: col + (dir === 'left' ? -1 : 1), index };
			if (target.col < 0 || target.col >= h.present.columns.length || target.index < 0) return h;
			if (target.col === col && target.index >= h.present.columns[col].length) return h;
			return edit(h, (p) => {
				const [block] = p.columns[col].splice(index, 1);
				const dest = p.columns[target.col];
				dest.splice(Math.min(target.index, dest.length), 0, block);
			});
		}

		case 'removeBlocks': {
			const ids = new Set(action.ids);
			return edit(h, (p) => void (p.columns = p.columns.map((c) => c.filter((b) => !ids.has(b.id)))), action.history !== false);
		}

		case 'duplicateBlock':
			return edit(h, (p) => {
				const found = findBlock(p, action.id);
				if (!found) return;
				const copy = normalizeBlock(structuredClone(current(found.block)))!; // current(): a plain copy of the draft
				copy.id = action.newId;
				copy.variant = found.block.variant;
				p.columns[found.col].splice(found.index + 1, 0, copy);
			});

		case 'setVariant':
			return edit(h, (p) => {
				const found = findBlock(p, action.id);
				if (found) found.block.variant = action.variant;
			});

		case 'addItem':
			return edit(h, (p) => {
				const block = findBlock(p, action.id)?.block;
				if (block) (block.items ??= []).push({ label: '', text: '' });
			});

		case 'removeItem':
			return edit(h, (p) => void findBlock(p, action.id)?.block.items?.splice(action.index, 1));

		case 'moveItem':
			return edit(h, (p) => {
				const items = findBlock(p, action.id)?.block.items;
				const j = action.index + action.dir;
				if (!items || j < 0 || j >= items.length) return;
				[items[action.index], items[j]] = [items[j], items[action.index]];
			});

		case 'setName':
			return edit(h, (p) => void (p.names[action.index] && (p.names[action.index][action.part] = action.value)), false);

		case 'addName':
			return edit(h, (p) => void p.names.push({ key: action.key ?? '', value: '' }));

		case 'removeName':
			return edit(h, (p) => void p.names.splice(action.index, 1));
	}
}
