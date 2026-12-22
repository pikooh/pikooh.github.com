import { useEditor, usePaper } from '../../state/EditorContext';
import { BLOCKS, FIELDS, ITEM_LABELS, SPACE_SIZES, TYPE_LABELS, TYPE_NOUNS, VARIANTS, VARIANT_LABELS, findBlock, uid, type Block } from '../../state/model';
import { pickOther } from '../../state/random';
import { useBlockActions } from '../../state/useBlockActions';
import { ImagePicker } from '../ImagePicker/ImagePicker';
import { blockItems } from '../Picker/items';
import { useToast } from '../Toast/Toast';
import { Field } from './Field';
import { ItemRows } from './ItemRows';
import { NameChips } from './NameChips';
import { PaneHeader } from './PaneHeader';
import { ReplaceActions } from './ReplaceActions';
import { Segmented } from './Segmented';

/** Edits the selected block. */
export function BlockForm({ block, onInsertName }: { block: Block; onInsertName: (key: string) => void }) {
	const paper = usePaper();
	const { dispatch, select } = useEditor();
	const { remove } = useBlockActions();
	const toast = useToast();
	const nudge = (dir: 'up' | 'down' | 'left' | 'right') => dispatch({ type: 'nudgeBlock', id: block.id, dir });
	const { col, index } = findBlock(paper, block.id)!;

	// Pre-made content of the same type, to swap in (keeps the block's place and frame).
	const templates = BLOCKS.filter((t) => t.type === block.type);
	const replaceContent = (key: string | null) => {
		const template = key === null ? pickOther(templates, (t) => t.title === block.title) : BLOCKS[Number(key)];
		dispatch({ type: 'replaceContent', id: block.id, template });
	};

	return (
		<>
			<PaneHeader title={TYPE_LABELS[block.type]} />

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
					Duplicate
				</button>
				<button type="button" className="danger" onClick={() => remove(block)}>
					Remove
				</button>
			</div>

			{templates.length > 1 && (
				<ReplaceActions
					what={TYPE_LABELS[block.type]}
					pickerTitle={`Choose ${TYPE_NOUNS[block.type]}`}
					pickerHint="Replaces the text of the selected block. It keeps its place on the page and its frame, and you can still edit every word afterwards."
					items={() => blockItems(paper.theme, block.type, block.title)}
					onReplace={replaceContent}
				/>
			)}

			<div className="pane-row">
				<Segmented
					label="Frame"
					value={block.variant}
					options={VARIANTS.map((v) => [v, VARIANT_LABELS[v]])}
					onChange={(variant) => dispatch({ type: 'setVariant', id: block.id, variant })}
				/>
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
			{block.type === 'space' && (
				<Segmented
					label="Size"
					value={block.height ?? 200}
					options={SPACE_SIZES}
					onChange={(height) => dispatch({ type: 'setHeight', id: block.id, height })}
				/>
			)}
			<NameChips onInsert={onInsertName} />
			{FIELDS[block.type].map((f) => (
				<Field key={f.key} blockId={block.id} path={f.key} label={f.label} value={block[f.key] ?? ''} multiline={f.multiline} />
			))}
			{block.type in ITEM_LABELS && <ItemRows block={block} />}

			<p className="muted small">Tip: drag the block on the paper to move it. Del removes it, Esc goes back to the paper settings.</p>
		</>
	);
}
