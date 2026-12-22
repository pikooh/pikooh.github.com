import {
	DndContext,
	DragOverlay,
	MeasuringStrategy,
	MouseSensor,
	TouchSensor,
	useSensor,
	useSensors,
	type DragEndEvent,
	type DragMoveEvent,
	type DragStartEvent,
} from '@dnd-kit/core';
import { useEffect, useRef, useState } from 'react';
import { BlockView } from '../components/Block/Block';
import { EditPane } from '../components/EditPane/EditPane';
import { ErrorBoundary } from '../components/ErrorBoundary/ErrorBoundary';
import { Paper } from '../components/Paper/Paper';
import { Sidebar } from '../components/Sidebar/Sidebar';
import { Topbar } from '../components/Topbar/Topbar';
import { ToastProvider, useToast } from '../components/Toast/Toast';
import { EditorProvider, useEditor } from '../state/EditorContext';
import { PAGES, PAGE_MARGIN_MM, TYPE_LABELS, findBlock, materialize, type Block } from '../state/model';
import { saveEdition, setCurrentEdition } from '../state/storage';
import { collisionDetection, dropTargetFor, sameTarget, type DragData, type SegmentData } from './dnd';
import { useImageInput } from './imageInput';
import '../styles/theme.css';
import '../styles/themes/elven.css';
import '../styles/themes/rough.css';
import '../styles/ui.css';
import './App.css';

/** The whole newspaper editor. Mounted as a client-only island by index.astro. */
export default function App() {
	return (
		<EditorProvider>
			<ToastProvider>
				{/* Inside the providers, so the paper and its undo history survive a crash. */}
				<ErrorBoundary>
					<Editor />
				</ErrorBoundary>
			</ToastProvider>
		</EditorProvider>
	);
}

function Editor() {
	const { paper, dispatch, select, layout, trimPending, setTrimPending, stageZoom, setDropTarget, setDraggingId } = useEditor();
	const toast = useToast();

	useAutosave();
	useKeyboardShortcuts();
	useImageInput();

	// A random edition should fill exactly one page: once laid out, drop whatever spilled over.
	useEffect(() => {
		if (!trimPending || layout?.paper !== paper) return;
		if (paper.overflow === 'pages' && layout.spilledIds.length) {
			dispatch({ type: 'removeBlocks', ids: layout.spilledIds, history: false });
		}
		setTrimPending(false);
	}, [trimPending, layout, paper, dispatch, setTrimPending]);

	// ── Drag & drop ──
	const sensors = useSensors(
		useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), // a plain click still selects
		useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }), // swipes still scroll
	);
	const [preview, setPreview] = useState<{ block: Block; width: number } | null>(null);
	// On smaller screens the sidebar is a drawer (see Sidebar.css).
	const [libraryOpen, setLibraryOpen] = useState(false);
	const [previewHeight, setPreviewHeight] = useState(90);

	const onDragStart = ({ active }: DragStartEvent) => {
		setLibraryOpen(false); // the drawer would cover part of the paper
		const data = active.data.current as DragData;
		const rect = active.rect.current.initial;
		if (data.kind === 'block') {
			const block = findBlock(paper, data.blockId)?.block;
			if (!block || !rect) return;
			setDraggingId(block.id);
			setPreview({ block, width: rect.width / stageZoom });
			setPreviewHeight(Math.min(rect.height / stageZoom, 240));
		} else {
			const column = document.querySelector('.sheet .column');
			const width = column ? column.getBoundingClientRect().width / stageZoom : 260;
			setPreview({ block: materialize(data.template), width });
			setPreviewHeight(90);
		}
	};

	const targetFor = (over: DragMoveEvent['over']) =>
		over ? dropTargetFor(over.data.current as SegmentData, previewHeight) : null;

	const onDragMove = ({ over }: DragMoveEvent) => {
		const next = targetFor(over);
		setDropTarget((prev) => (sameTarget(prev, next) ? prev : next));
	};

	const endDrag = () => {
		setPreview(null);
		setDropTarget(null);
		setDraggingId(null);
	};

	const onDragEnd = ({ active, over }: DragEndEvent) => {
		const target = targetFor(over);
		const data = active.data.current as DragData;
		endDrag();
		if (!target) return;
		if (data.kind === 'block') {
			dispatch({ type: 'moveBlock', id: data.blockId, col: target.col, index: target.index });
		} else {
			const block = materialize(data.template);
			dispatch({ type: 'addBlock', block, col: target.col, index: target.index });
			select(block.id, data.template.title ? undefined : 'title');
			toast(`${TYPE_LABELS[block.type]} added.`, { undo: true });
		}
	};

	return (
		<DndContext
			sensors={sensors}
			collisionDetection={collisionDetection}
			measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
			onDragStart={onDragStart}
			onDragMove={onDragMove}
			onDragEnd={onDragEnd}
			onDragCancel={endDrag}
		>
			<style>{`@page { size: ${PAGES[paper.pageSize].css}; margin: ${PAGE_MARGIN_MM}mm; }`}</style>
			<div className="app">
				<Topbar libraryOpen={libraryOpen} onToggleLibrary={() => setLibraryOpen((open) => !open)} />
				<Sidebar open={libraryOpen} onClose={() => setLibraryOpen(false)} />
				<Paper />
				<EditPane />
			</div>
			<DragOverlay dropAnimation={null}>
				{preview && (
					<div className="paper drag-preview" data-theme={paper.theme} style={{ width: preview.width, zoom: stageZoom }}>
						<BlockView block={preview.block} />
					</div>
				)}
			</DragOverlay>
		</DndContext>
	);
}

/** Saves to the browser shortly after every change, and says so (once) when the browser is full. */
function useAutosave() {
	const { paper, editionId } = useEditor();
	const toast = useToast();
	const warned = useRef(false);
	useEffect(() => {
		const timer = setTimeout(() => {
			if (saveEdition(editionId, paper)) {
				setCurrentEdition(editionId);
				warned.current = false;
			}
			else if (!warned.current) {
				warned.current = true;
				toast('Browser storage is full (big images?), so changes aren’t kept here. Use “Save file”.');
			}
		}, 250);
		return () => clearTimeout(timer);
	}, [paper, editionId, toast]);
}

/** Esc: back to the paper settings. Del: remove the selected block. Cmd/Ctrl+Z: undo (outside text fields). */
function useKeyboardShortcuts() {
	const { paper, dispatch, selectedId, select } = useEditor();
	const toast = useToast();
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			const inField = (e.target as HTMLElement).closest?.('input, textarea');
			if (e.key === 'Escape') {
				if (selectedId) {
					(document.activeElement as HTMLElement | null)?.blur();
					select(null);
				}
				return;
			}
			if (inField) return;
			if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
				e.preventDefault();
				dispatch({ type: 'undo' });
			} else if (e.key === 'Delete' || e.key === 'Backspace') {
				const block = findBlock(paper, selectedId)?.block; // the lead story can't be removed
				if (!block) return;
				e.preventDefault();
				dispatch({ type: 'removeBlocks', ids: [block.id] });
				select(null);
				toast(`${TYPE_LABELS[block.type]} removed.`, { undo: true });
			}
		};
		document.addEventListener('keydown', onKey);
		return () => document.removeEventListener('keydown', onKey);
	}, [selectedId, paper, dispatch, select, toast]);
}
