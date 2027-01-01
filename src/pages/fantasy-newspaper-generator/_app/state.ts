import { useCallback } from 'react';
import { produce } from 'immer';
import type { DragDropManager, DragEndEvent, DragMoveEvent, DragOverEvent } from '@dnd-kit/react';
import { isSortable } from '@dnd-kit/react/sortable';
import { move } from '@dnd-kit/helpers';
import { useLocalStorage } from 'usehooks-ts';
import type { Item, ItemData, PaperConfig } from './content/types';

// Column id -> the items in that column, top to bottom.
export type Layout = Record<string, Item[]>;

// preview item (shows where a library card will land) needs an ID, too
export const PREVIEW_ID = 'library-preview';

const initialLayout: Layout = {
	'col-1': [],
	'col-2': [],
	'col-3': [],
};

export function useLayout() {
	const [layout, setLayout] = useLocalStorage<Layout>('fng:layout', initialLayout);

	const updateLayout = useCallback((recipe: (draft: Layout) => void) => {
		setLayout((layout) => produce(layout, recipe));
	}, [setLayout]);

	// Reordering items already on the page
	const moveItem = useCallback((event: DragOverEvent) => {
		// Library cards are handled by previewFromLibrary.
		if (event.operation.source?.type === 'library') {
			return;
		}
		setLayout((layout) => move(layout, event));
	}, [setLayout]);

	// dragging from the library to the page, render a preview
	const previewFromLibrary = useCallback((event: DragMoveEvent, manager: DragDropManager) => {
		const { source, target, position } = event.operation;
		if (source?.type !== 'library' || !target) {
			return;
		}

		// element under the pointer: column itself or the one the hovered item
		const column = String(isSortable(target) ? target.group : target.id);

		// preview goes after every item whose middle is above the pointer
		// ignore the preview itself >:(
		let index = 0;
		for (const droppable of manager.registry.droppables) {
			if (
				isSortable(droppable) &&
				droppable.group === column &&
				droppable.shape &&
				droppable.shape.center.y < position.current.y &&
				droppable.id !== PREVIEW_ID
			) {
				index++;
			}
		}

		// no change/invalid drop --> abort
		if (!layout[column] || layout[column][index]?.id === PREVIEW_ID) {
			return;
		}

		updateLayout((draft) => {
			removePreview(draft);
			draft[column].splice(index, 0, { ...(source.data.item as ItemData), id: PREVIEW_ID } as Item);
		});
	}, [layout, updateLayout]);

	// dropping a library card: preview turns into real item or remove it if aborted/invalid
	const addFromLibrary = useCallback((event: DragEndEvent) => {
		const { source, target, canceled } = event.operation;
		if (source?.type !== 'library') {
			return;
		}

		updateLayout((draft) => {
			const preview = Object.values(draft).flat().find((item) => item.id === PREVIEW_ID);
			if (preview && !canceled && target) {
				preview.id = crypto.randomUUID();
			} else {
				removePreview(draft);
			}
		});
	}, [updateLayout]);

	return { layout, updateLayout, moveItem, previewFromLibrary, addFromLibrary };
}

const removePreview = (draft: Layout) => {
	for (const column of Object.keys(draft)) {
		draft[column] = draft[column].filter((item) => item.id !== PREVIEW_ID);
	}
}

const initialPaperConfig: PaperConfig = {
	size: 'a4',
	columns: 3,
	title: 'The Daily Grimoire',
};

export function usePaperConfig() {
	const [paperConfig, setPaperConfig] = useLocalStorage<PaperConfig>('fng:paper-config', initialPaperConfig);

	const updatePaperConfig = useCallback((recipe: (draft: PaperConfig) => void) => {
		setPaperConfig((config) => produce(config, recipe));
	}, [setPaperConfig]);

	return { paperConfig, updatePaperConfig };
}
