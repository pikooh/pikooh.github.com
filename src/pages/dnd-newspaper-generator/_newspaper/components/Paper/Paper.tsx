import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { LEAD, useEditor } from '../../state/EditorContext';
import { SHEET_WIDTH, sheetMetrics } from '../../state/model';
import { PaperViewContext } from '../../state/PaperView';
import { Sheet, type Segment } from '../Sheet/Sheet';
import { fitByShrinking, measureOverflow } from './pagination';
import './Paper.css';

/** Where each column continues on the next page: breaks[col][p] = index of the first block on page p + 2. */
interface Flow {
	key: string;
	breaks: number[][];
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
	const { layout, setLayout, stageZoom, setStageZoom, selectedId } = editor;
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

	// Everything that can change the layout. Selection and dragging don't.
	const contentKey = useMemo(
		() =>
			JSON.stringify([paper.columns, paper.names, paper.lead, paper.masthead, paper.columnCount, paper.pageSize, paper.overflow, paper.theme, fontsLoaded]),
		[paper, fontsLoaded],
	);
	const [flow, setFlow] = useState<Flow>({ key: '', breaks: [], scale: 1, done: false });
	const current = flow.key === contentKey;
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

		if (shrink) {
			setFlow({ key: contentKey, breaks: [], scale: fitByShrinking(sheets[0]), done: true });
			return;
		}
		const last = sheets.length - 1;
		const next = measureOverflow(sheets[last], last, breaks);
		if (next && last < 19) setFlow({ key: contentKey, breaks: next, scale: 1, done: false });
		else setFlow({ key: contentKey, breaks, scale: 1, done: true });
	});

	// Report the finished layout (page count, scale, what spilled over) to the rest of the editor.
	useEffect(() => {
		if (!current || !flow.done || !fontsReady) return;
		if (layout?.key === contentKey && layout.paper === paper) return;
		setLayout({
			key: contentKey,
			paper,
			pages: pageCount,
			shrinkScale: scale,
			spilledIds: paper.columns.flatMap((blocks, c) => (breaks[c]?.length ? blocks.slice(breaks[c][0]).map((b) => b.id) : [])),
		});
	});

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
