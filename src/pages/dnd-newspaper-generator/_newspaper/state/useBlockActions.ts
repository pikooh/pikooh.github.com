import { useToast } from '../components/Toast/Toast';
import { useEditor } from './EditorContext';
import { TYPE_LABELS, materialize, type Block, type Template } from './model';

/**
 * Adding and removing blocks, the same way everywhere (library click, drag & drop, ✕, Remove button,
 * Delete key): do it, open or close it in the edit pane, and say so with an Undo toast.
 */
export function useBlockActions() {
	const { dispatch, select, selectedId } = useEditor();
	const toast = useToast();
	return {
		/** Adds a template as a new block: at `col`/`index`, or at the end of the emptiest column. */
		add(template: Template, where?: { col: number; index: number }) {
			const block = materialize(template);
			dispatch({ type: 'addBlock', block, ...where });
			select(block.id, template.title ? undefined : 'title'); // a blank one: start typing its title
			toast(`${TYPE_LABELS[block.type]} added.`, { undo: true });
		},
		remove(block: Block) {
			dispatch({ type: 'removeBlocks', ids: [block.id] });
			if (block.id === selectedId) select(null);
			toast(`${TYPE_LABELS[block.type]} removed.`, { undo: true });
		},
	};
}
