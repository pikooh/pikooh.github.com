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
import { useCallback, useEffect, useRef, useState } from 'react';
import { BlockView } from '../components/Block/Block';
import { EditPane } from '../components/EditPane/EditPane';
import { ErrorBoundary } from '../components/ErrorBoundary/ErrorBoundary';
import { Paper } from '../components/Paper/Paper';
import { Sidebar } from '../components/Sidebar/Sidebar';
import { Topbar } from '../components/Topbar/Topbar';
import { ToastProvider, useToast } from '../components/Toast/Toast';
import { EditorProvider, useEditor, usePaper } from '../state/EditorContext';
import { PAGES, PAGE_MARGIN_MM, findBlock, materialize, type Block } from '../state/model';
import { fileBaseName, saveEdition, setCurrentEdition } from '../state/storage';
import { PaperView } from '../state/PaperView';
import { useBlockActions } from '../state/useBlockActions';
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

/**
 * The editor's layout and drag & drop. It doesn't read the paper itself (only getPaper() in event
 * handlers), so it doesn't redraw while you type; parts that need the paper read it themselves.
 */
function Editor() {
	const { dispatch, getPaper, stageZoom, setDropTarget } = useEditor();
	const { add } = useBlockActions();

	useKeyboardShortcuts();
	useImageInput();

	// ── Drag & drop ──
	const sensors = useSensors(
		useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), // a plain click still selects
		useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }), // swipes still scroll
	);
	const [preview, setPreview] = useState<{ block: Block; width: number } | null>(null);
	// On smaller screens the sidebar is a drawer (see Sidebar.css). useCallback keeps these the same
	// functions on every render, so Topbar and Sidebar (memo) don't redraw while you type.
	const [libraryOpen, setLibraryOpen] = useState(false);
	const toggleLibrary = useCallback(() => setLibraryOpen((open) => !open), []);
	const closeLibrary = useCallback(() => setLibraryOpen(false), []);
	const [previewHeight, setPreviewHeight] = useState(90);

	const onDragStart = ({ active }: DragStartEvent) => {
		setLibraryOpen(false); // the drawer would cover part of the paper
		const data = active.data.current as DragData;
		const rect = active.rect.current.initial;
		if (data.kind === 'block') {
			const block = findBlock(getPaper(), data.blockId)?.block;
			if (!block || !rect) return;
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
	};

	const onDragEnd = ({ active, over }: DragEndEvent) => {
		const target = targetFor(over);
		const data = active.data.current as DragData;
		endDrag();
		if (!target) return;
		if (data.kind === 'block') {
			dispatch({ type: 'moveBlock', id: data.blockId, col: target.col, index: target.index });
		} else {
			add(data.template, target);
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
			<Autosave />
			<PrintPageSize />
			<PrintFileName />
			<div className="app">
				<Topbar libraryOpen={libraryOpen} onToggleLibrary={toggleLibrary} />
				<Sidebar open={libraryOpen} onClose={closeLibrary} />
				<Paper />
				<EditPane />
			</div>
			<DragOverlay dropAnimation={null}>{preview && <DragPreview block={preview.block} width={preview.width} />}</DragOverlay>
		</DndContext>
	);
}

/** The block following the pointer while dragging. */
function DragPreview({ block, width }: { block: Block; width: number }) {
	const paper = usePaper();
	const { stageZoom } = useEditor();
	return (
		<div className="paper drag-preview" data-theme={paper.theme} style={{ width, zoom: stageZoom }}>
			<PaperView paper={paper}>
				<BlockView block={block} />
			</PaperView>
		</div>
	);
}

/** Tells the browser the page size to print on (A4 or Letter). */
function PrintPageSize() {
	const { pageSize } = usePaper();
	return <style>{`@page { size: ${PAGES[pageSize].css}; margin: ${PAGE_MARGIN_MM}mm; }`}</style>;
}

/**
 * "Print / PDF": the browser suggests the page's title as the PDF's file name. While printing, the
 * title is the paper's name (like the other downloads: "the-daily-grimoire-no-17"), then back again.
 * Also when printing with Cmd/Ctrl+P.
 */
function PrintFileName() {
	const { getPaper } = useEditor();
	useEffect(() => {
		let pageTitle = '';
		const before = () => {
			pageTitle = document.title;
			document.title = fileBaseName(getPaper());
		};
		const after = () => {
			if (pageTitle) document.title = pageTitle;
		};
		window.addEventListener('beforeprint', before);
		window.addEventListener('afterprint', after);
		return () => {
			window.removeEventListener('beforeprint', before);
			window.removeEventListener('afterprint', after);
		};
	}, [getPaper]);
	return null;
}

/**
 * Saves to the browser shortly after every change, and says so (once) when the browser is full.
 * When the tab is closed or hidden (switching apps on a phone), it saves right away instead of waiting.
 */
function Autosave() {
	const paper = usePaper();
	const { editionId } = useEditor();
	const toast = useToast();
	const warned = useRef(false);
	const pending = useRef<(() => void) | null>(null); // the save that's waiting, if any

	useEffect(() => {
		const save = () => {
			pending.current = null;
			if (saveEdition(editionId, paper)) {
				setCurrentEdition(editionId);
				warned.current = false;
			} else if (!warned.current) {
				warned.current = true;
				toast('Browser storage is full (big images?). Use "Save file" to keep your changes.');
			}
		};
		pending.current = save;
		const timer = setTimeout(save, 250);
		return () => clearTimeout(timer);
	}, [paper, editionId, toast]);

	useEffect(() => {
		const saveNow = () => pending.current?.();
		const onVisibility = () => document.visibilityState === 'hidden' && saveNow();
		window.addEventListener('pagehide', saveNow);
		document.addEventListener('visibilitychange', onVisibility);
		return () => {
			window.removeEventListener('pagehide', saveNow);
			document.removeEventListener('visibilitychange', onVisibility);
		};
	}, []);
	return null;
}

/**
 * Esc: back to the paper settings. Del: remove the selected block. Cmd/Ctrl+Z: undo.
 * Not while typing in a text field, or in an open window or menu (Help, a picker, the Editions menu):
 * those keys mean something else there, and the paper behind it shouldn't change.
 */
function useKeyboardShortcuts() {
	const { dispatch, getPaper, selectedId, select } = useEditor();
	const { remove } = useBlockActions();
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
			if (inField || (e.target as HTMLElement).closest?.('dialog, [popover]')) return;
			if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
				e.preventDefault();
				dispatch({ type: 'undo' });
			} else if (e.key === 'Delete' || e.key === 'Backspace') {
				const block = findBlock(getPaper(), selectedId)?.block; // the lead story can't be removed
				if (!block) return;
				e.preventDefault();
				remove(block);
			}
		};
		document.addEventListener('keydown', onKey);
		return () => document.removeEventListener('keydown', onKey);
	}, [selectedId, getPaper, dispatch, select, remove]);
}
