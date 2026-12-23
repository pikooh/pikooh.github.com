import { useMemo } from 'react';
import { useToast } from '../components/Toast/Toast';
import { useEditor } from './EditorContext';
import { TYPE_LABELS, materialize, type Block, type Template } from './model';

/**
 * Adding and removing blocks, the same way everywhere (library click, drag & drop, ✕, Remove button,
 * Delete key): do it, open or close it in the edit pane, and an Undo toast after removing.
 */
export function useBlockActions() {
	const { dispatch, select, selectedId } = useEditor();
	const toast = useToast();
	// useMemo: the same functions until something they use changes (the keyboard shortcuts in App.tsx
	// re-attach their listener whenever `remove` changes).
	return useMemo(() => ({
		/** Adds a template as a new block: at `col`/`index`, or at the end of the emptiest column. */
		add(template: Template, where?: { col: number; index: number }) {
			const block = materialize(template);
			dispatch({ type: 'addBlock', block, ...where });
			select(block.id, template.title ? undefined : 'title'); // a blank one: start typing its title
		},
		remove(block: Block) {
			dispatch({ type: 'removeBlocks', ids: [block.id] });
			if (block.id === selectedId) select(null);
			toast(`${TYPE_LABELS[block.type]} removed.`, { undo: true });
		},
	}), [dispatch, select, selectedId, toast]);
}
