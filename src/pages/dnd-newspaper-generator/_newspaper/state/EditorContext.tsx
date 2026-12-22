// Shared editor state: the paper (with undo), the selected block, and what the paper layout reports back.

import { createContext, useCallback, useContext, useMemo, useReducer, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { defaultPaper, findBlock, randomPaper, uid, type Paper } from './model';
import { canUndo, reducer, type Action } from './reducer';
import { loadCurrentEdition, loadEdition, saveEdition, setCurrentEdition } from './storage';

/** Selection id of the lead story (block ids are UUIDs, so this can't clash). */
export const LEAD = 'lead';

/** What the paper reports after laying itself out. */
export interface LayoutInfo {
	/** Identifies the paper content this layout belongs to. */
	key: string;
	/** The exact paper object that was measured. */
	paper: Paper;
	pages: number;
	shrinkScale: number;
	/** Blocks that ended up on page 2 or later. */
	spilledIds: string[];
}

/** Where a dragged block would land. `index` counts in the logical column, before removing the dragged block. */
export interface DropTarget {
	col: number;
	index: number;
	page: number;
	height: number;
}

interface Editor {
	paper: Paper;
	dispatch: (action: Action) => void;
	/** Which edition (saved paper) is open. See storage.ts. */
	editionId: string;
	/** Saves the open edition, then opens another one. */
	openEdition: (id: string) => void;
	/** Saves the open edition, then starts a new one with `paper`. Returns its id. */
	startEdition: (paper: Paper) => string;
	canUndo: boolean;
	/** What's open in the edit pane: a block id, LEAD for the lead story, or null for the paper itself. */
	selectedId: string | null;
	select: (id: string | null, focusPath?: string) => void;
	/** Asks the edit pane to focus a field; `n` changes on every request. */
	focusRequest: { path: string; n: number } | null;
	layout: LayoutInfo | null;
	setLayout: (info: LayoutInfo) => void;
	/** True until the first edition has been trimmed to one page (first visit only). */
	trimPending: boolean;
	setTrimPending: (v: boolean) => void;
	stageZoom: number;
	setStageZoom: (z: number) => void;
	dropTarget: DropTarget | null;
	setDropTarget: Dispatch<SetStateAction<DropTarget | null>>;
	draggingId: string | null;
	setDraggingId: (id: string | null) => void;
}

const EditorContext = createContext<Editor | null>(null);

export function EditorProvider({ children }: { children: ReactNode }) {
	const [initial] = useState(() => {
		const saved = loadCurrentEdition();
		return saved ? { ...saved, firstVisit: false } : { id: uid(), paper: randomPaper(defaultPaper()), firstVisit: true };
	});
	const [editionId, setEditionId] = useState(initial.id);
	const [history, dispatch] = useReducer(reducer, { present: initial.paper, past: [], typingFrom: null });
	const [selected, setSelected] = useState<string | null>(null);
	const [focusRequest, setFocusRequest] = useState<Editor['focusRequest']>(null);
	const [layout, setLayout] = useState<LayoutInfo | null>(null);
	const [trimPending, setTrimPending] = useState(initial.firstVisit);
	const [stageZoom, setStageZoom] = useState(1);
	const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
	const [draggingId, setDraggingId] = useState<string | null>(null);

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

	const value = useMemo<Editor>(
		() => ({
			paper,
			dispatch,
			editionId,
			openEdition,
			startEdition,
			canUndo: canUndo(history),
			selectedId,
			select,
			focusRequest,
			layout,
			setLayout,
			trimPending,
			setTrimPending,
			stageZoom,
			setStageZoom,
			dropTarget,
			setDropTarget,
			draggingId,
			setDraggingId,
		}),
		[paper, editionId, openEdition, startEdition, canUndo(history), selectedId, select, focusRequest, layout, trimPending, stageZoom, dropTarget, draggingId],
	);

	return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}

export function useEditor() {
	const editor = useContext(EditorContext);
	if (!editor) throw new Error('useEditor must be used inside <EditorProvider>');
	return editor;
}
