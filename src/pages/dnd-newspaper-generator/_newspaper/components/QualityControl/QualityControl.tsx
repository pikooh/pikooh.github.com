import { useEditor, usePaper } from '../../state/EditorContext';
import { MAX_PAGES, PAGES, TYPE_LABELS, findBlock, sameTypeAndTitle, type Block } from '../../state/model';
import { findUnfilled } from '../../state/names';
import './QualityControl.css';

/**
 * The checks, worked out in one place for both the panel and the dot on the Library button
 * (useNeedsAttention), so the two always agree.
 */
function useChecks() {
	const paper = usePaper();
	const { layout } = useEditor();
	const pages = layout?.pages ?? 1;
	const blocks = paper.columns.flat();
	// Copies: blocks with a title that an earlier block already has (e.g. a ready-made one added twice).
	const copies = blocks.filter((b, i) => b.title && blocks.findIndex((other) => sameTypeAndTitle(other, b)) !== i);
	const checks = {
		/** Runs onto more than one page: how many, and how full the last one is (0 to 1). */
		runsOver: pages > 1,
		pages,
		lastPageFill: layout?.lastPageFill ?? 0,
		/** Too long for MAX_PAGES pages: the rest is cut off. */
		capped: layout?.capped ?? false,
		/** "Shrink to fit" can't shrink it enough: the bottom of the page is cut off. */
		clipped: layout?.clipped ?? false,
		/** Blocks longer than a page, still in the paper (the layout can be a moment behind). */
		tooTall: (layout?.tooTall ?? []).flatMap((id) => findBlock(paper, id)?.block ?? []),
		/** Blocks used more than once: the first copy of each (the second time it appears). */
		repeated: copies.filter((b, i) => copies.findIndex((other) => sameTypeAndTitle(other, b)) === i),
		/** [NAME]s used in the text, but not filled in. */
		unfilled: findUnfilled(paper),
	};
	const any =
		checks.runsOver ||
		checks.capped ||
		checks.clipped ||
		checks.tooTall.length > 0 ||
		checks.repeated.length > 0 ||
		checks.unfilled.length > 0;
	return { ...checks, any };
}

/** True when a check needs attention (shows a dot on the Library button on small screens). */
export const useNeedsAttention = () => useChecks().any;

/**
 * Checks before printing: does the paper fit on one page, is anything in it twice, and is every [NAME] filled in?
 * Only shown when one of them fails, with a way to fix it (shrink to fit, jump to a block or a name).
 */
export function QualityControl() {
	const paper = usePaper();
	const { dispatch, select } = useEditor();
	const { any, runsOver, pages, lastPageFill, capped, clipped, tooTall, repeated, unfilled } = useChecks();
	if (!any) return null;

	// How full the last page is, rounded to 5% (a rough figure is all that's needed).
	const fill = Math.max(5, Math.round(lastPageFill * 20) * 5);

	// Jumps to the name's value field in the Names panel, adding the name to the list first if needed.
	const fillIn = (key: string) => {
		if (!paper.names.some((n) => n.key.trim().toUpperCase() === key)) dispatch({ type: 'addName', key });
		setTimeout(() => document.querySelector<HTMLInputElement>(`[data-name-key="${CSS.escape(key)}"]`)?.focus());
	};

	return (
		<section className="panel quality-control" aria-label="Quality Control">
			<h2>Quality Control</h2>

			{runsOver && (
				<div className="qc-check">
					<p className="qc-warn">
						Runs onto {pages} {PAGES[paper.pageSize].label} pages. Page {pages} is{fill < 50 ? ' only' : ''} about{' '}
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
						second paper for them. Nobody's got time to read over {MAX_PAGES} pages, geez.
					</p>
				</div>
			)}

			{tooTall.length > 0 && (
				<div className="qc-check">
					<p className="qc-warn">Longer than a whole page, so the end is cut off:</p>
					<BlockList blocks={tooTall} onSelect={select} />
				</div>
			)}

			{repeated.length > 0 && (
				<div className="qc-check">
					<p className="qc-warn">Used more than once:</p>
					<BlockList blocks={repeated} onSelect={select} />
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

/**
 * Blocks by name, as buttons: a click selects the block (to shorten it, remove a copy...). Long names
 * end in "..."; the tooltip shows the whole name.
 */
function BlockList({ blocks, onSelect }: { blocks: Block[]; onSelect: (id: string) => void }) {
	return (
		<div className="qc-list">
			{blocks.map((block) => {
				const name = block.title || `Empty ${TYPE_LABELS[block.type].toLowerCase()}`;
				return (
					<button key={block.id} type="button" className="qc-block" title={name} onClick={() => onSelect(block.id)}>
						{name}
					</button>
				);
			})}
		</div>
	);
}
