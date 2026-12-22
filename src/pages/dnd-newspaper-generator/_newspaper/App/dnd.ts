// Drag & drop helpers for dnd-kit.
//
// Drop targets are the column segments on each sheet (see Sheet). Where exactly a block lands
// is worked out from the pointer position against the blocks in that segment.

import { pointerWithin, type CollisionDetection } from '@dnd-kit/core';
import type { DropTarget } from '../state/EditorContext';
import type { Template } from '../state/model';

export type DragData = { kind: 'block'; blockId: string } | { kind: 'template'; template: Template };
export interface SegmentData {
	kind: 'segment';
	col: number;
	start: number;
	page: number;
}

/** Only column segments count as drop targets, and only when the pointer is inside one. */
export const collisionDetection: CollisionDetection = (args) =>
	pointerWithin(args).filter((c) => (c.data?.droppableContainer.data.current as SegmentData | undefined)?.kind === 'segment');

/** Tracks the real pointer position (dnd-kit's delta also includes auto-scrolling). */
export const pointer = { x: 0, y: 0 };
if (typeof window !== 'undefined') {
	const track = (x: number, y: number) => {
		pointer.x = x;
		pointer.y = y;
	};
	window.addEventListener('pointermove', (e) => track(e.clientX, e.clientY), { passive: true });
	window.addEventListener('touchmove', (e) => e.touches[0] && track(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
}

/**
 * Where a drop over `segment` would land: after every block whose middle is above the pointer.
 * The dragged block itself still counts (DropTarget indexes are "before removal").
 */
export function dropTargetFor(segment: SegmentData, height: number): DropTarget | null {
	const column = document.querySelector<HTMLElement>(`.column[data-col="${segment.col}"][data-page="${segment.page}"]`);
	return column ? targetInColumn(column, pointer.y, height) : null;
}

/** The same for any point on screen (used for files dragged in from outside the browser). */
export function dropTargetAt(x: number, y: number, height: number): DropTarget | null {
	const column = document.elementFromPoint(x, y)?.closest<HTMLElement>('.column[data-col]');
	return column ? targetInColumn(column, y, height) : null;
}

function targetInColumn(column: HTMLElement, y: number, height: number): DropTarget {
	const above = [...column.querySelectorAll(':scope > .block')].filter((b) => {
		const r = b.getBoundingClientRect();
		return r.top + r.height / 2 < y;
	}).length;
	const { col, page, start } = column.dataset;
	return { col: Number(col), index: Number(start) + above, page: Number(page), height };
}

export const sameTarget = (a: DropTarget | null, b: DropTarget | null) =>
	a === b || (!!a && !!b && a.col === b.col && a.index === b.index && a.page === b.page);
