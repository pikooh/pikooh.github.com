import { useDroppable } from '@dnd-kit/core';
import type { CSSProperties, ReactNode } from 'react';
import { useEditor } from '../../state/EditorContext';
import { usePaperView } from '../../state/PaperView';
import { PaperBlock } from '../Block/Block';
import { FrontMatter, RunningHead } from '../FrontMatter/FrontMatter';
import './Sheet.css';

/** Width of the sheet's content box: SHEET_WIDTH minus the horizontal padding in Sheet.css. */
export const SHEET_CONTENT_WIDTH = 900 - 2 * 44;

/** The part of a logical column that is shown on one page: blocks [start, end). */
export interface Segment {
	col: number;
	start: number;
	end: number;
}

interface SheetProps {
	page: number;
	segments: Segment[];
	/** "Shrink to fit": the content is laid out wider and zoomed down by this factor. */
	scale?: number;
}

/** One page-sized sheet of the paper. */
export function Sheet({ page, segments, scale }: SheetProps) {
	const { select } = useEditor();
	const paper = usePaperView();
	return (
		<div
			className="sheet"
			data-page={page}
			onClick={(e) => {
				// Clicking empty paper goes back to editing the front page.
				if (!(e.target as HTMLElement).closest('.block, [data-field]')) select(null);
			}}
		>
			<div
				className="sheet-inner"
				style={scale ? { zoom: scale, width: SHEET_CONTENT_WIDTH / scale } : undefined}
			>
				{page === 1 ? <FrontMatter /> : <RunningHead page={page} />}
				<div className="columns" style={{ '--cols': paper.columnCount } as CSSProperties}>
					{segments.map((s) => (
						<Column key={s.col} page={page} segment={s} />
					))}
				</div>
			</div>
		</div>
	);
}

function Column({ page, segment }: { page: number; segment: Segment }) {
	const { dropTarget } = useEditor();
	const paper = usePaperView();
	const { col, start, end } = segment;
	const { setNodeRef } = useDroppable({ id: `seg:${col}:${page}`, data: { kind: 'segment', col, start, page } });

	const target = dropTarget && dropTarget.page === page && dropTarget.col === col ? dropTarget : null;

	const children: ReactNode[] = [];
	paper.columns[col].slice(start, end).forEach((block, i) => {
		if (target?.index === start + i) children.push(<Placeholder key="placeholder" height={target.height} />);
		children.push(<PaperBlock key={block.id} block={block} />);
	});
	if (target && target.index === end) children.push(<Placeholder key="placeholder" height={target.height} />);

	return (
		<div ref={setNodeRef} className="column" data-col={col} data-page={page} data-start={start}>
			{children}
		</div>
	);
}

function Placeholder({ height }: { height: number }) {
	return <div className="drop-placeholder" style={{ height }} />;
}
