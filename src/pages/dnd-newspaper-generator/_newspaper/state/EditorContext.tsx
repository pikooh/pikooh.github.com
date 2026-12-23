// Shared editor state, in two parts:
// - usePaper(): the paper itself. It changes with every keystroke.
// - useEditor(): everything else (selection, undo, layout, drag & drop, and the functions that change
//   things). It changes rarely, so components that don't need the paper don't redraw while you type.

import { createContext, useCallback, useContext, useMemo, useReducer, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { defaultPaper, findBlock, randomPaper, uid, type Paper } from './model';
import { rememberAction } from './feedback';
import { canUndo, reducer, type Action } from './reducer';
import { loadCurrentEdition, loadEdition, saveEdition, setCurrentEdition } from './storage';

/** Selection id of the lead story (block ids are UUIDs, so this can't clash). */
export const LEAD = 'lead';

/** What the paper reports after laying itself out. */
interface LayoutInfo {
	/** The paper that was measured. */
	paper: Paper;
	pages: number;
	/** How far down the last page the content reaches: 0 (empty) to 1 (full). */
	lastPageFill: number;
}

/** Where a dragged block would land. `index` counts in the logical column, before removing the dragged block. */
export interface DropTarget {
	col: number;
	index: number;
	page: number;
	height: number;
}

interface Editor {
	/** Changes the paper (see reducer.ts). */
	dispatch: (action: Action) => void;
	/**
	 * The paper right now, for event handlers (drag & drop, keys) that need it at that moment only.
	 * Unlike usePaper(), calling it doesn't redraw your component on every change.
	 */
	getPaper: () => Paper;
	/** Which edition (saved paper) is open. See storage.ts. */
	editionId: string;
	/** Saves the open edition, then opens another one. */
	openEdition: (id: string) => void;
	/** Saves the open edition, then starts a new one with `paper`. Returns its id. */
	startEdition: (paper: Paper) => string;
	/**
	 * Shows a random paper (see randomPaper), in this edition (undoable) or as a new one, and trims
	 * it to exactly one page once it has been laid out.
	 */
	showRandom: (paper: Paper, where: 'this edition' | 'new edition') => void;
	canUndo: boolean;
	/** What's open in the edit pane: a block id, LEAD for the lead story, or null for the paper itself. */
	selectedId: string | null;
	select: (id: string | null, focusPath?: string) => void;
	/** Asks the edit pane to focus a field; `n` changes on every request. */
	focusRequest: { path: string; n: number } | null;
	/** The finished layout of the paper: page count, shrink scale, what spilled over. */
	layout: LayoutInfo | null;
	/** Called by Paper whenever it has finished laying out. */
	reportLayout: (info: LayoutInfo) => void;
	/**
	 * Called by Paper when page 1 of a paper overflows: if it's a fresh random paper (see showRandom),
	 * removes the blocks that didn't fit and returns true. Otherwise does nothing and returns false.
	 */
	trimRandom: (spilledIds: string[]) => boolean;
	stageZoom: number;
	setStageZoom: (z: number) => void;
	dropTarget: DropTarget | null;
	setDropTarget: Dispatch<SetStateAction<DropTarget | null>>;
}

const EditorContext = createContext<Editor | null>(null);
const PaperContext = createContext<Paper | null>(null);

export function EditorProvider({ children }: { children: ReactNode }) {
	const [initial] = useState(() => {
		const saved = loadCurrentEdition();
		return saved ? { ...saved, firstVisit: false } : { id: uid(), paper: randomPaper(defaultPaper()), firstVisit: true };
	});
	const [editionId, setEditionId] = useState(initial.id);
	const [history, dispatchRaw] = useReducer(reducer, { present: initial.paper, past: [], typingFrom: null });
	// Every change, also noted (just its kind) for bug reports: see feedback.ts.
	const dispatch = useCallback((action: Action) => {
		rememberAction(action);
		dispatchRaw(action);
	}, []);
	const [selected, setSelected] = useState<string | null>(null);
	const [focusRequest, setFocusRequest] = useState<Editor['focusRequest']>(null);
	const [layout, setLayout] = useState<LayoutInfo | null>(null);
	const [stageZoom, setStageZoom] = useState(1);
	const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

	const paper = history.present;
	// A selection that no longer exists (deleted, undone) falls back to the paper settings.
	const selectedId = selected === LEAD || findBlock(paper, selected) ? selected : null;

	const select = useCallback((id: string | null, focusPath?: string) => {
		setSelected(id);
		if (focusPath) setFocusRequest((r) => ({ path: focusPath, n: (r?.n ?? 0) + 1 }));
	}, []);

	// Stable functions that always see the current edition.
	const latest = useRef({ editionId, paper });
	latest.current = { editionId, paper };

	const switchTo = useCallback((id: string, next: Paper) => {
		const { editionId: currentId, paper: currentPaper } = latest.current;
		saveEdition(currentId, currentPaper); // don't lose the last few keystrokes (autosave is debounced)
		saveEdition(id, next);
		setCurrentEdition(id);
		setEditionId(id);
		setSelected(null);
		setLayout(null);
		dispatch({ type: 'load', paper: next });
	}, []);
	const openEdition = useCallback(
		(id: string) => {
			const next = id !== latest.current.editionId && loadEdition(id);
			if (next) switchTo(id, next);
		},
		[switchTo],
	);
	const startEdition = useCallback(
		(next: Paper) => {
			const id = uid();
			switchTo(id, next);
			return id;
		},
		[switchTo],
	);

	// A random paper should fill exactly one page: the first time it's laid out, drop whatever spilled over.
	const trimPending = useRef(initial.firstVisit);
	const getPaper = useCallback(() => latest.current.paper, []);

	const showRandom = useCallback(
		(next: Paper, where: 'this edition' | 'new edition') => {
			if (where === 'new edition') startEdition(next);
			else {
				dispatch({ type: 'replace', paper: next });
				setSelected(null);
			}
			trimPending.current = true;
		},
		[startEdition],
	);

	// Paper calls this while it lays out page 1, before anything is painted, so the blocks that get
	// dropped are never shown on a page 2 (which would appear and vanish again).
	const trimRandom = useCallback((spilledIds: string[]) => {
		if (!trimPending.current) return false;
		trimPending.current = false;
		dispatch({ type: 'removeBlocks', ids: spilledIds, history: false });
		return true;
	}, []);

	const reportLayout = useCallback((info: LayoutInfo) => {
		if (info.paper !== latest.current.paper) return; // an old layout: the paper has changed since
		trimPending.current = false; // it fitted (or is shrunk to fit): nothing to trim
		// Only store it if something changed, so the rest of the editor doesn't redraw for nothing.
		setLayout((prev) =>
			prev && prev.pages === info.pages && prev.lastPageFill === info.lastPageFill
				? prev
				: info,
		);
	}, []);

	const undoable = canUndo(history);
	const value = useMemo<Editor>(
		() => ({
			dispatch,
			getPaper,
			editionId,
			openEdition,
			startEdition,
			showRandom,
			canUndo: undoable,
			selectedId,
			select,
			focusRequest,
			layout,
			reportLayout,
			trimRandom,
			stageZoom,
			setStageZoom,
			dropTarget,
			setDropTarget,
		}),
		[editionId, openEdition, startEdition, showRandom, undoable, selectedId, select, focusRequest, layout, reportLayout, trimRandom, stageZoom, dropTarget],
	);

	return (
		<EditorContext.Provider value={value}>
			<PaperContext.Provider value={paper}>{children}</PaperContext.Provider>
		</EditorContext.Provider>
	);
}

/** The paper being edited (always the latest; it changes with every keystroke). */
export function usePaper() {
	const paper = useContext(PaperContext);
	if (!paper) throw new Error('usePaper must be used inside <EditorProvider>');
	return paper;
}

export function useEditor() {
	const editor = useContext(EditorContext);
	if (!editor) throw new Error('useEditor must be used inside <EditorProvider>');
	return editor;
}
