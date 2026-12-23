// The paper as the newspaper display sees it. <Paper> shows a *deferred* copy, so typing in the
// edit pane stays instant while the (more expensive) newspaper layout catches up a moment later.
// Other places that show bits of a paper (drag preview, Browse... previews) show the live paper.

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { nameMap } from './names';
import type { Paper } from './model';

const PaperViewContext = createContext<Paper | null>(null);
// The names ([TOWN] --> "Waterdeep") on their own, so a text only redraws when the names change.
const NamesContext = createContext<Map<string, string>>(new Map());

/** Wrap anything that shows parts of a paper (blocks, front page) in this. */
export function PaperView({ paper, children }: { paper: Paper; children: ReactNode }) {
	const names = useMemo(() => nameMap(paper.names), [paper.names]);
	return (
		<PaperViewContext.Provider value={paper}>
			<NamesContext.Provider value={names}>{children}</NamesContext.Provider>
		</PaperViewContext.Provider>
	);
}

/** The paper being shown. */
export function usePaperView(): Paper {
	const paper = useContext(PaperViewContext);
	if (!paper) throw new Error('usePaperView must be used inside <PaperView>');
	return paper;
}

/** The names of the paper being shown, for filling in [NAME] placeholders. */
export const useNames = () => useContext(NamesContext);
