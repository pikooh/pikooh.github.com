import { useDeferredValue, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { LEAD, useEditor } from '../../state/EditorContext';
import { SHEET_WIDTH, sheetMetrics, type Paper as PaperData } from '../../state/model';
import { PaperViewContext } from '../../state/PaperView';
import { Sheet, type Segment } from '../Sheet/Sheet';
import { fitByShrinking, measureOverflow } from './pagination';
import './Paper.css';

/** Never lay out more pages than this (a runaway block can't make endless pages). */
const MAX_PAGES = 20;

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
	/** "Shrink to fit": how much the content is scaled down. */
	scale: number;
	done: boolean;
}

/**
 * The newspaper: one or more page-sized sheets.
 *
 * Pagination needs real block heights, so it works in passes: render, measure the last sheet in a
 * layout effect, and if blocks stick out, move them to a new page and render again. All passes
 * happen before the browser paints, so there's no flicker.
 */
export function Paper() {
	const editor = useEditor();
	const { setLayout, stageZoom, setStageZoom, selectedId } = editor;
	// Render from a deferred copy: typing in the edit pane stays instant, the paper follows when idle.
	const paper = useDeferredValue(editor.paper);
	const stageRef = useRef<HTMLElement>(null);
	const sheetsRef = useRef<HTMLDivElement>(null);
	const shrink = paper.overflow === 'shrink';

	// Layout changes once web fonts arrive, so wait for them before trusting measurements, and
	// measure again whenever more arrive (each style loads its fonts the first time it's used).
	const [fontsLoaded, setFontsLoaded] = useState(0);
	const fontsReady = fontsLoaded > 0;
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
	const [flow, setFlow] = useState<Flow>({ paper: null, fonts: 0, breaks: [], scale: 1, done: false });
	const current = flow.paper === paper && flow.fonts === fontsLoaded;
	const breaks = current && !shrink ? flow.breaks : [];
	const scale = current && shrink ? flow.scale : 1;

	const pageCount = 1 + Math.max(0, ...Array.from(breaks, (b) => b?.length ?? 0));
	const pages: Segment[][] = Array.from({ length: pageCount }, (_, p) =>
		paper.columns.map((blocks, col) => {
			const b = breaks[col] ?? [];
			const start = p === 0 ? 0 : (b[p - 1] ?? blocks.length);
			return { col, start, end: b[p] ?? blocks.length };
		}),
	);

	// Pagination / shrinking passes.
	useLayoutEffect(() => {
		if (current && flow.done) return;
		const sheets = [...sheetsRef.current!.querySelectorAll<HTMLElement>('.sheet')];

		const base = { paper, fonts: fontsLoaded };
		if (shrink) {
			setFlow({ ...base, breaks: [], scale: fitByShrinking(sheets[0]), done: true });
			return;
		}
		const last = sheets.length - 1;
		const next = measureOverflow(sheets[last], last, breaks);
		if (next && sheets.length < MAX_PAGES) setFlow({ ...base, breaks: next, scale: 1, done: false });
		else setFlow({ ...base, breaks, scale: 1, done: true });
	});

	// Once a layout is finished, report it (page count, scale, what spilled over) to the rest of the editor.
	useEffect(() => {
		if (!current || !flow.done || !fontsReady) return;
		setLayout({
			paper,
			pages: pageCount,
			shrinkScale: scale,
			spilledIds: paper.columns.flatMap((blocks, c) => (breaks[c]?.length ? blocks.slice(breaks[c][0]).map((b) => b.id) : [])),
		});
		// eslint-disable-next-line react-hooks/exhaustive-deps -- only when a layout pass finishes
	}, [flow, fontsReady]);

	// Bring a newly selected block into view (e.g. one just added from the library).
	useEffect(() => {
		if (!selectedId) return;
		const selector = selectedId === LEAD ? '.lead' : `[data-block-id="${selectedId}"]`;
		sheetsRef.current?.querySelector(selector)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
	}, [selectedId]);

	const { sheetHeight, printZoom } = sheetMetrics(paper.pageSize);
	return (
		<main className="stage" ref={stageRef}>
			<div
				className={`paper${shrink ? ' is-shrink' : ''}`}
				data-theme={paper.theme}
				style={{ '--sheet-h': `${sheetHeight}px`, '--print-zoom': printZoom } as CSSProperties}
			>
				<div className="sheets" ref={sheetsRef} style={{ zoom: stageZoom }}>
					<PaperViewContext.Provider value={paper}>
						{pages.map((segments, p) => (
							<Sheet key={p} page={p + 1} segments={segments} scale={shrink ? scale : undefined} />
						))}
					</PaperViewContext.Provider>
				</div>
			</div>
		</main>
	);
}
