// The paper as the newspaper display sees it. Paper provides a *deferred* copy, so typing in the
// edit pane stays instant while the (more expensive) newspaper layout catches up a moment later.

import { createContext, useContext } from 'react';
import { useEditor } from './EditorContext';
import type { Paper } from './model';

export const PaperViewContext = createContext<Paper | null>(null);

/** The paper to display: the deferred copy inside <Paper>, the live one elsewhere (e.g. drag preview). */
export function usePaperView(): Paper {
	const view = useContext(PaperViewContext);
	const { paper } = useEditor();
	return view ?? paper;
}
