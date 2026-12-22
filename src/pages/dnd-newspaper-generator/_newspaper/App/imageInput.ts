// Getting pictures into image blocks: paste (Cmd/Ctrl+V) and files dropped from outside the browser.
// (The upload button lives in the edit pane, see ImagePicker.)
//
// Images aren't uploaded anywhere: they're downscaled and stored inside the paper as data URLs,
// so they survive a reload and travel with "Save file".

import { useEffect, useRef } from 'react';
import { useToast } from '../components/Toast/Toast';
import { useEditor } from '../state/EditorContext';
import { BLANKS, findBlock, materialize, type BlockImage } from '../state/model';
import { dropTargetAt, sameTarget } from './dnd';

/** Size limits after downscaling: enough for a newspaper column, small enough for browser storage. */
const MAX_WIDTH = 500;
const MAX_HEIGHT = 800;
const JPEG_QUALITY = 0.85;
const PLACEHOLDER_HEIGHT = 180;

export const imageFiles = (data: DataTransfer | null) => [...(data?.files ?? [])].filter((f) => f.type.startsWith('image/'));
const carriesFiles = (data: DataTransfer | null) => !!data && [...data.types].includes('Files');

/** Reads, downscales and re-encodes an image file. Rejects if it isn't a readable image. */
export async function readImageFile(file: File): Promise<BlockImage> {
	const url = URL.createObjectURL(file);
	try {
		const img = new Image();
		img.src = url;
		await img.decode();
		const scale = Math.min(1, MAX_WIDTH / img.naturalWidth, MAX_HEIGHT / img.naturalHeight);
		const w = Math.round(img.naturalWidth * scale);
		const h = Math.round(img.naturalHeight * scale);
		if (!w || !h) throw new Error('Empty image');
		const canvas = document.createElement('canvas');
		canvas.width = w;
		canvas.height = h;
		const ctx = canvas.getContext('2d')!;
		ctx.fillStyle = '#fff'; // transparent areas; blends into the paper on screen (see Block.css)
		ctx.fillRect(0, 0, w, h);
		ctx.drawImage(img, 0, 0, w, h);
		return { src: canvas.toDataURL('image/jpeg', JPEG_QUALITY), w, h };
	} finally {
		URL.revokeObjectURL(url);
	}
}

type Where = { blockId: string } | { col?: number; index?: number };

/**
 * Paste an image anywhere: it goes into the selected image block, or into a new image block.
 * Drop image files on the paper: onto an image block to replace its picture, anywhere else in a
 * column to add a new image block right there.
 */
export function useImageInput() {
	const editor = useEditor();
	const toast = useToast();
	const latest = useRef({ ...editor, toast });
	latest.current = { ...editor, toast };

	useEffect(() => {
		const place = async (file: File, where: Where) => {
			let image: BlockImage;
			try {
				image = await readImageFile(file);
			} catch {
				latest.current.toast('That file couldn’t be read as an image.');
				return;
			}
			const { dispatch, select, toast } = latest.current;
			if ('blockId' in where) {
				dispatch({ type: 'setImage', id: where.blockId, image });
				select(where.blockId);
				toast('Image placed.', { undo: true });
			} else {
				const block = materialize({ ...BLANKS.image, image });
				dispatch({ type: 'addBlock', block, col: where.col, index: where.index });
				select(block.id);
				toast('Image added.', { undo: true });
			}
		};

		/** Without a better place: into the selected image block, or a new block after the selected one. */
		const defaultPlace = (): Where => {
			const { getPaper, selectedId } = latest.current;
			const found = findBlock(getPaper(), selectedId);
			if (!found) return {};
			return found.block.type === 'image' ? { blockId: found.block.id } : { col: found.col, index: found.index + 1 };
		};

		const imageBlockAt = (el: Element | null) => {
			const node = el?.closest<HTMLElement>('[data-block-id]');
			const block = findBlock(latest.current.getPaper(), node?.dataset.blockId ?? null)?.block;
			return block?.type === 'image' && node ? { block, node } : null;
		};

		const onPaste = (e: ClipboardEvent) => {
			const file = imageFiles(e.clipboardData)[0];
			if (!file) return;
			// Pasting into a text field: if there's text too, that's probably what was meant.
			const inField = (e.target as HTMLElement).closest?.('input, textarea');
			if (inField && e.clipboardData?.types.includes('text/plain')) return;
			e.preventDefault();
			place(file, defaultPlace());
		};

		let highlighted: HTMLElement | null = null;
		const highlight = (node: HTMLElement | null) => {
			if (node === highlighted) return;
			highlighted?.classList.remove('is-file-over');
			node?.classList.add('is-file-over');
			highlighted = node;
		};
		const reset = () => {
			highlight(null);
			latest.current.setDropTarget(null);
		};

		const onDragOver = (e: DragEvent) => {
			if (!carriesFiles(e.dataTransfer)) return;
			e.preventDefault(); // allow dropping (and stop the browser from opening the file)
			e.dataTransfer!.dropEffect = 'copy';
			const onBlock = imageBlockAt(document.elementFromPoint(e.clientX, e.clientY));
			highlight(onBlock?.node ?? null);
			const target = onBlock ? null : dropTargetAt(e.clientX, e.clientY, PLACEHOLDER_HEIGHT);
			latest.current.setDropTarget((prev) => (sameTarget(prev, target) ? prev : target));
		};

		const onDragLeave = (e: DragEvent) => {
			if (!e.relatedTarget) reset(); // left the window
		};

		const onDrop = (e: DragEvent) => {
			if (!carriesFiles(e.dataTransfer)) return;
			e.preventDefault();
			reset();
			const file = imageFiles(e.dataTransfer)[0];
			if (!file) {
				latest.current.toast('Only images can be dropped onto the paper.');
				return;
			}
			const el = document.elementFromPoint(e.clientX, e.clientY);
			const onBlock = imageBlockAt(el);
			const target = dropTargetAt(e.clientX, e.clientY, PLACEHOLDER_HEIGHT);
			place(file, onBlock ? { blockId: onBlock.block.id } : target ? { col: target.col, index: target.index } : defaultPlace());
		};

		document.addEventListener('paste', onPaste);
		document.addEventListener('dragover', onDragOver);
		document.addEventListener('dragleave', onDragLeave);
		document.addEventListener('drop', onDrop);
		return () => {
			document.removeEventListener('paste', onPaste);
			document.removeEventListener('dragover', onDragOver);
			document.removeEventListener('dragleave', onDragLeave);
			document.removeEventListener('drop', onDrop);
		};
	}, []);
}
