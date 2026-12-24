import { memo, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { LEAD, useEditor, usePaper } from '../../state/EditorContext';
import { MAX_PAGES, SHEET_WIDTH, sheetMetrics, type Paper as PaperData } from '../../state/model';
import { PaperView } from '../../state/PaperView';
import { Sheet, type Segment } from '../Sheet/Sheet';
import { fitByShrinking, measureFill, measureOverflow, measureTooTall } from './pagination';
import './Paper.css';

const NO_BREAKS: number[][] = [];

/** The blocks that don't fit on page 1: every block from a column's first break on. */
const spilledIds = (paper: PaperData, breaks: number[][]) =>
	paper.columns.flatMap((blocks, c) => (breaks[c]?.length ? blocks.slice(breaks[c][0]).map((b) => b.id) : []));

/** The layout worked out so far, for one version of the paper. */
interface Flow {
	/** The paper (and fonts) it was worked out for: anything else means "start again". */
	paper: PaperData | null;
	fonts: number;
	/**
	 * Where each column continues on the next page: breaks[col][i] is the index of the first block
	 * of that column on page i + 2 (page 1 always starts at block 0).
	 */
	breaks: number[][];
	/** "Shrink to fit": how much the content is scaled down, and whether it still doesn't fit. */
	scale: number;
	clipped: boolean;
	done: boolean;
}

/**
 * The newspaper: one or more page-sized sheets.
 *
 * Pagination needs real block heights, so it works in passes: render, measure the last sheet in a
 * layout effect, and if blocks stick out, move them to a new page and render again. All passes
 * happen before the browser paints, so there's no flicker.
 */
export const Paper = memo(function Paper() {
	const { reportLayout, trimRandom, stageZoom, setStageZoom, selectedId } = useEditor();
	// Render from a deferred copy: typing in the edit pane stays instant, the paper follows when idle.
	// (While you type, this component runs twice per key: first with the old copy, which redraws
	// nothing below thanks to the memos, then with the new one.)
	const paper = useDeferredValue(usePaper());
	const stageRef = useRef<HTMLElement>(null);
	const sheetsRef = useRef<HTMLDivElement>(null);
	const shrink = paper.overflow === 'shrink';

	// Layout changes once web fonts arrive, so wait for them before trusting measurements, and
	// measure again whenever more arrive (each style loads its fonts the first time it's used).
	// fontsDone() is checked after measuring: a style's fonts only start loading once the page is
	// laid out with them, so before that the browser can't know they're missing.
	const [fontsLoaded, setFontsLoaded] = useState(0);
	const fontsDone = () => fontsLoaded > 0 && document.fonts.status === 'loaded';
	useEffect(() => {
		const bump = () => setFontsLoaded((n) => n + 1);
		document.fonts.ready.then(bump);
		document.fonts.addEventListener('loadingdone', bump);
		return () => document.fonts.removeEventListener('loadingdone', bump);
	}, []);

	// Zoom the sheets to fit the stage on smaller screens.
	useLayoutEffect(() => {
		const stage = stageRef.current!;
		const update = () => {
			const padding = parseFloat(getComputedStyle(stage).paddingLeft) * 2;
			setStageZoom(Math.min(1, Math.max(0.3, (stage.clientWidth - padding) / SHEET_WIDTH)));
		};
		update();
		const observer = new ResizeObserver(update);
		observer.observe(stage);
		return () => observer.disconnect();
	}, [setStageZoom]);

	// Every change to the paper makes a new paper object (see reducer.ts), so comparing objects is
	// enough to know whether the layout is up to date. Selection and dragging aren't in the paper.
	const [flow, setFlow] = useState<Flow>({ paper: null, fonts: 0, breaks: [], scale: 1, clipped: false, done: false });
	const current = flow.paper === paper && flow.fonts === fontsLoaded;
	const breaks = current && !shrink ? flow.breaks : NO_BREAKS;
	const scale = current && shrink ? flow.scale : 1;

	// Which blocks go on which page. Memoized, so the sheets (memo too) only redraw when it changes.
	const pages: Segment[][] = useMemo(() => {
		const pageCount = 1 + Math.max(0, ...Array.from(breaks, (b) => b?.length ?? 0));
		return Array.from({ length: pageCount }, (_, p) =>
			paper.columns.map((blocks, col) => {
				const b = breaks[col] ?? [];
				const start = p === 0 ? 0 : (b[p - 1] ?? blocks.length);
				return { col, start, end: b[p] ?? blocks.length };
			}),
		);
	}, [breaks, paper.columns]);

	// While a new layout is worked out, the paper briefly has fewer pages (each change starts again
	// from one page). Keep the stage as tall as the last finished layout meanwhile: otherwise a
	// browser can pull the scroll position up to page 1, and it stays there once the pages are back.
	// The height is measured once per finished layout and zoom (the zoom changes when the window is resized).
	const held = useRef<{ height: number; flow: Flow | null; zoom: number }>({ height: 0, flow: null, zoom: 0 });

	// Pagination / shrinking passes.
	useLayoutEffect(() => {
		const stage = stageRef.current!;
		if (current && flow.done) {
			if (held.current.flow !== flow || held.current.zoom !== stageZoom) {
				stage.style.minHeight = '';
				held.current = { height: stage.offsetHeight, flow, zoom: stageZoom };
			}
			return;
		}
		if (held.current.height) stage.style.minHeight = `${held.current.height}px`;
		const sheets = [...sheetsRef.current!.querySelectorAll<HTMLElement>('.sheet')];

		const base = { paper, fonts: fontsLoaded };
		if (shrink) {
			setFlow({ ...base, breaks: [], ...fitByShrinking(sheets[0]), done: true });
			return;
		}
		const last = sheets.length - 1;
		const next = measureOverflow(sheets[last], last, breaks);
		// A fresh random paper keeps only what fits on page 1: trim it now, instead of adding a page 2
		// that would flash up and vanish again. (Only once the fonts are in: measurements before that aren't reliable.)
		if (next && last === 0 && fontsDone() && trimRandom(paper, spilledIds(paper, next))) {
			setFlow({ ...base, breaks: [], scale: 1, clipped: false, done: true });
			return;
		}
		if (next && sheets.length < MAX_PAGES) setFlow({ ...base, breaks: next, scale: 1, clipped: false, done: false });
		else setFlow({ ...base, breaks, scale: 1, clipped: false, done: true });
	});

	// Once a layout is finished, report it (page count, how full the last page is) to the rest of the editor.
	useEffect(() => {
		if (!current || !flow.done || !fontsDone()) return;
		const sheets = [...sheetsRef.current!.querySelectorAll<HTMLElement>('.sheet')];
		// Stopped at MAX_PAGES with blocks still sticking out of the last page (the same check as a layout pass).
		const capped = !shrink && pages.length >= MAX_PAGES && measureOverflow(sheets.at(-1)!, pages.length - 1, breaks) !== null;
		reportLayout({
			paper,
			pages: pages.length,
			lastPageFill: measureFill(sheets.at(-1)!),
			clipped: shrink && flow.clipped,
			// When shrunk, `clipped` says it all. When capped, what sticks out of the last page is
			// the leftovers, not blocks longer than a page.
			tooTall: shrink ? [] : measureTooTall(capped ? sheets.slice(0, -1) : sheets),
			capped,
		});
		// eslint-disable-next-line react-hooks/exhaustive-deps -- only when a layout pass finishes
	}, [flow, fontsLoaded]);

	// Bring a newly selected block into view (e.g. one just added from the library). It may not be on
	// the paper yet (the paper is drawn a moment later, see useDeferredValue above) or still move to
	// another page, so wait until the layout is finished.
	const scrollTo = useRef<string | null>(null);
	useEffect(() => {
		scrollTo.current = selectedId;
	}, [selectedId]);
	useEffect(() => {
		if (!scrollTo.current || !current || !flow.done) return;
		const selector = scrollTo.current === LEAD ? '.lead' : `[data-block-id="${scrollTo.current}"]`;
		const el = sheetsRef.current?.querySelector(selector);
		if (!el) return; // not drawn yet: try again after the next render
		el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
		scrollTo.current = null;
	});

	const { sheetHeight, printZoom } = sheetMetrics(paper.pageSize);
	return (
		<main className="stage" ref={stageRef}>
			<div
				className={`paper${shrink ? ' is-shrink' : ''}`}
				data-theme={paper.theme}
				style={{ '--sheet-h': `${sheetHeight}px`, '--print-zoom': printZoom } as CSSProperties}
			>
				<div className="sheets" ref={sheetsRef} style={{ zoom: stageZoom }}>
					<PaperView paper={paper}>
						{pages.map((segments, p) => (
							<Sheet key={p} page={p + 1} segments={segments} scale={shrink ? scale : undefined} />
						))}
					</PaperView>
				</div>
			</div>
		</main>
	);
});
