import { useEditor, usePaper } from '../../state/EditorContext';
import { MAX_PAGES, PAGES, TYPE_LABELS, findBlock } from '../../state/model';
import { findUnfilled } from '../../state/names';
import './QualityControl.css';

/**
 * True when a check below needs attention: the paper runs onto more pages, something is cut off
 * (a block longer than a page, or too much even when shrunk), or a [NAME] isn't filled in.
 */
export function useNeedsAttention(): boolean {
	const paper = usePaper();
	const { layout } = useEditor();
	const layoutProblem = layout !== null && (layout.pages > 1 || layout.clipped || layout.capped || layout.tooTall.length > 0);
	return layoutProblem || findUnfilled(paper).length > 0;
}

/**
 * Checks before printing: does the paper fit on one page, and is every [NAME] filled in?
 * Only shown when one of them fails, with a way to fix it (shrink to fit, jump to a block or a name).
 */
export function QualityControl() {
	const paper = usePaper();
	const { dispatch, layout, select } = useEditor();
	const unfilled = findUnfilled(paper);
	const runsOver = layout !== null && layout.pages > 1;
	const clipped = layout !== null && layout.clipped;
	const capped = layout !== null && layout.capped;
	// Blocks longer than a page, still in the paper (the layout can be a moment behind).
	const tooTall = (layout?.tooTall ?? []).flatMap((id) => findBlock(paper, id)?.block ?? []);
	if (!runsOver && !clipped && tooTall.length === 0 && unfilled.length === 0) return null;

	// How full the last page is, rounded to 5% (a rough figure is all that's needed).
	const fill = runsOver ? Math.max(5, Math.round(layout.lastPageFill * 20) * 5) : 0;

	// Jumps to the name's value field in the Names panel, adding the name to the list first if needed.
	const fillIn = (key: string) => {
		if (!paper.names.some((n) => n.key.trim().toUpperCase() === key)) dispatch({ type: 'addName', key });
		setTimeout(() => document.querySelector<HTMLInputElement>(`[aria-label="Value for [${key}]"]`)?.focus());
	};

	return (
		<section className="panel quality-control" aria-label="Quality Control">
			<h2>Quality Control</h2>

			{runsOver && (
				<div className="qc-check">
					<p className="qc-warn">
						Runs onto {layout.pages} {PAGES[paper.pageSize].label} pages. Page {layout.pages} is{fill < 50 ? ' only' : ''} about{' '}
						{fill}% full.
					</p>
					<button type="button" onClick={() => dispatch({ type: 'setSetting', overflow: 'shrink' })}>
						Shrink to fit one page
					</button>
				</div>
			)}

			{capped && (
				<div className="qc-check">
					<p className="qc-warn">
						Only the first {MAX_PAGES} pages are shown: the rest doesn't fit and is cut off. Remove some blocks, or start a
						second paper for them. Nobody's got time to read over 20 pages, geez.
					</p>
				</div>
			)}

			{tooTall.length > 0 && (
				<div className="qc-check">
					<p className="qc-warn">Longer than a whole page, so the end is cut off:</p>
					<div className="qc-list">
						{tooTall.map((block) => {
							const name = block.title || `Empty ${TYPE_LABELS[block.type].toLowerCase()}`;
							return (
								// Selects it, so you can shorten it. The tooltip shows the whole name when it's cut off with "...".
								<button key={block.id} type="button" className="qc-block" title={name} onClick={() => select(block.id)}>
									{name}
								</button>
							);
						})}
					</div>
				</div>
			)}

			{clipped && (
				<div className="qc-check">
					<p className="qc-warn">Too long to fit even when shrunk: the bottom of the page is cut off.</p>
					<button type="button" onClick={() => dispatch({ type: 'setSetting', overflow: 'pages' })}>
						Use more pages instead
					</button>
				</div>
			)}

			{unfilled.length > 0 && (
				<div className="qc-check">
					<p className="qc-warn">Used in the text, but not filled in:</p>
					<div className="qc-list">
						{unfilled.map((key) => (
							<button key={key} type="button" className="chip" onClick={() => fillIn(key)}>
								[{key}]
							</button>
						))}
					</div>
				</div>
			)}
		</section>
	);
}
