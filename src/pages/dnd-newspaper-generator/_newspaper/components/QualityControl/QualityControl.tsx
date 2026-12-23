import { useEditor, usePaper } from '../../state/EditorContext';
import { PAGES, TYPE_LABELS, findBlock } from '../../state/model';
import { findUnfilled } from '../../state/names';
import './QualityControl.css';

/** True when a check below needs attention: the paper runs onto more pages, or a [NAME] isn't filled in. */
export function useNeedsAttention(): boolean {
	const paper = usePaper();
	const { layout } = useEditor();
	return (layout !== null && layout.pages > 1) || findUnfilled(paper).length > 0;
}

/**
 * Checks before printing: does the paper fit on one page, and is every [NAME] filled in?
 * Each problem comes with a way to fix it (shrink to fit, jump to a block or a name).
 */
export function QualityControl() {
	const paper = usePaper();
	const { dispatch, layout, select } = useEditor();
	const page = PAGES[paper.pageSize].label;
	const unfilled = findUnfilled(paper);

	// Jumps to the name's value field in the Names panel, adding the name to the list first if needed.
	const fillIn = (key: string) => {
		if (!paper.names.some((n) => n.key.trim().toUpperCase() === key)) dispatch({ type: 'addName', key });
		setTimeout(() => document.querySelector<HTMLInputElement>(`[aria-label="Value for [${key}]"]`)?.focus());
	};

	return (
		<section className="panel quality-control" aria-label="Quality control">
			<h2 className="ornament">Quality Control</h2>

			{layout && (
				<div className="qc-check">
					{layout.shrinkScale < 0.995 ? (
						<p className="qc-ok">
							Shrunk to {Math.round(layout.shrinkScale * 100)}% to fit one {page} page.
						</p>
					) : layout.pages === 1 ? (
						<p className="qc-ok">Fits on one {page} page.</p>
					) : (
						<>
							<p className="qc-warn">
								Runs onto {layout.pages} {page} pages. These moved to page 2 or later:
							</p>
							<div className="qc-list">
								{layout.spilledIds.map((id) => {
									const block = findBlock(paper, id)?.block;
									if (!block) return null;
									const name = block.title || `Empty ${TYPE_LABELS[block.type].toLowerCase()}`;
									return (
										<button key={id} type="button" className="qc-item" title={`Select "${name}"`} onClick={() => select(id)}>
											{name}
										</button>
									);
								})}
							</div>
							<button type="button" onClick={() => dispatch({ type: 'setSetting', overflow: 'shrink' })}>
								Shrink to fit one page
							</button>
						</>
					)}
				</div>
			)}

			<div className="qc-check">
				{unfilled.length === 0 ? (
					<p className="qc-ok">All names are filled in.</p>
				) : (
					<>
						<p className="qc-warn">Used in the text, but not filled in:</p>
						<div className="qc-list">
							{unfilled.map((key) => (
								<button key={key} type="button" className="chip" title={`Fill in [${key}]`} onClick={() => fillIn(key)}>
									[{key}]
								</button>
							))}
						</div>
					</>
				)}
			</div>
		</section>
	);
}
