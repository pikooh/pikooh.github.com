import { useCallback } from 'react';
import { produce } from 'immer';
import type { DragEndEvent, DragOverEvent } from '@dnd-kit/react';
import { isSortable } from '@dnd-kit/react/sortable';
import { move } from '@dnd-kit/helpers';
import { useLocalStorage } from 'usehooks-ts';
import type { Item, ItemData, PaperConfig } from './content/types';

// Column id -> the items in that column, top to bottom.
export type Layout = Record<string, Item[]>;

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

	const moveItem = useCallback((event: DragOverEvent) => {
		// Library cards aren't on the page yet: they're added on drop (addFromLibrary).
		if (event.operation.source?.type === 'library') {
			return;
		}
		setLayout((layout) => move(layout, event));
	}, [setLayout]);

	const addFromLibrary = useCallback((event: DragEndEvent) => {
		const { source, target, canceled } = event.operation;
		if (canceled || !source || !target || source.type !== 'library') {
			return;
		}

		const item = { ...(source.data.item as ItemData), id: crypto.randomUUID() } as Item;

		updateLayout((draft) => {
			if (isSortable(target)) {
				// Dropped on an item: insert above it.
				draft[String(target.group)]?.splice(target.index, 0, item);
			} else {
				// Dropped on a column (e.g. an empty one): add at the end.
				draft[String(target.id)]?.push(item);
			}
		});
	}, [updateLayout]);

	return { layout, updateLayout, moveItem, addFromLibrary };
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
