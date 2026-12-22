import { useEditor } from '../../state/EditorContext';
import { FIELDS, ITEM_TYPES, TYPE_LABELS, VARIANTS, VARIANT_LABELS, uid, type Block } from '../../state/model';
import { ImagePicker } from '../ImagePicker/ImagePicker';
import { useToast } from '../Toast/Toast';
import { Field } from './Field';
import { ItemRows } from './ItemRows';
import { NameChips } from './NameChips';

/** Edits the selected block. */
export function BlockForm({ block, onInsertName }: { block: Block; onInsertName: (key: string) => void }) {
	const { paper, dispatch, select } = useEditor();
	const toast = useToast();
	const set = (path: string) => (value: string) => dispatch({ type: 'setText', blockId: block.id, path, value });
	const nudge = (dir: 'up' | 'down' | 'left' | 'right') => dispatch({ type: 'nudgeBlock', id: block.id, dir });

	const col = paper.columns.findIndex((c) => c.some((b) => b.id === block.id));
	const index = paper.columns[col]?.findIndex((b) => b.id === block.id) ?? 0;

	return (
		<>
			<header className="pane-header">
				<div>
					<span className="pane-kicker">Editing</span>
					<h2>{TYPE_LABELS[block.type]}</h2>
				</div>
				<button type="button" className="icon" title="Back to front page (Esc)" aria-label="Close" onClick={() => select(null)}>
					✕
				</button>
			</header>

			<div className="pane-actions">
				<button
					type="button"
					onClick={() => {
						const newId = uid();
						dispatch({ type: 'duplicateBlock', id: block.id, newId });
						select(newId);
						toast('Duplicated. You are now editing the copy.', { undo: true });
					}}
				>
					⧉ Duplicate
				</button>
				<button
					type="button"
					className="danger"
					onClick={() => {
						dispatch({ type: 'removeBlocks', ids: [block.id] });
						select(null);
						toast(`${TYPE_LABELS[block.type]} removed.`, { undo: true });
					}}
				>
					🗑 Remove
				</button>
			</div>

			<div className="pane-row">
				<div className="pane-field">
					<span className="pane-label">Frame</span>
					<div className="segmented" role="group" aria-label="Frame">
						{VARIANTS.map((v) => (
							<button key={v} type="button" aria-pressed={block.variant === v} onClick={() => dispatch({ type: 'setVariant', id: block.id, variant: v })}>
								{VARIANT_LABELS[v]}
							</button>
						))}
					</div>
				</div>
				<div className="pane-field">
					<span className="pane-label">Move</span>
					<div className="segmented" role="group" aria-label="Move block">
						<button type="button" title="Previous column" aria-label="Move to previous column" disabled={col <= 0} onClick={() => nudge('left')}>←</button>
						<button type="button" title="Up" aria-label="Move up" disabled={index <= 0} onClick={() => nudge('up')}>↑</button>
						<button type="button" title="Down" aria-label="Move down" disabled={index >= paper.columns[col].length - 1} onClick={() => nudge('down')}>↓</button>
						<button type="button" title="Next column" aria-label="Move to next column" disabled={col >= paper.columns.length - 1} onClick={() => nudge('right')}>→</button>
					</div>
				</div>
			</div>

			{block.type === 'image' && <ImagePicker block={block} />}
			<NameChips onInsert={onInsertName} />
			{FIELDS[block.type].map((f) => (
				<Field key={f.key} path={f.key} label={f.label} value={block[f.key] ?? ''} multiline={f.multiline} onChange={set(f.key)} />
			))}
			{(block.items || ITEM_TYPES.includes(block.type)) && <ItemRows block={block} />}

			<p className="muted small">Tip: drag the block on the paper to move it. Del removes it, Esc goes back to the front page.</p>
		</>
	);
}
