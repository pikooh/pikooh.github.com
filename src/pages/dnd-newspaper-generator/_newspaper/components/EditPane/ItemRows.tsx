import { useEditor } from '../../state/EditorContext';
import { ITEM_LABELS, type Block } from '../../state/model';
import { Field } from './Field';

/** The lines of a horoscope or forecast: label + text, reorderable. */
export function ItemRows({ block }: { block: Block }) {
	const { dispatch, select } = useEditor();
	const [labelName, textName] = ITEM_LABELS[block.type] ?? ['Label', 'Text'];
	const items = block.items ?? [];
	const set = (path: string) => (value: string) => dispatch({ type: 'setText', blockId: block.id, path, value });

	return (
		<div className="pane-items">
			<span className="pane-items-label">Lines</span>
			{items.map((item, i) => (
				<div className="pane-item" key={i}>
					<div className="pane-item-fields">
						<Field path={`items.${i}.label`} label={labelName} value={item.label} onChange={set(`items.${i}.label`)} />
						<Field path={`items.${i}.text`} label={textName} value={item.text} multiline onChange={set(`items.${i}.text`)} />
					</div>
					<div className="pane-item-tools">
						<button type="button" className="icon" title="Move up" aria-label="Move line up" disabled={i === 0} onClick={() => dispatch({ type: 'moveItem', id: block.id, index: i, dir: -1 })}>
							↑
						</button>
						<button type="button" className="icon" title="Move down" aria-label="Move line down" disabled={i === items.length - 1} onClick={() => dispatch({ type: 'moveItem', id: block.id, index: i, dir: 1 })}>
							↓
						</button>
						<button type="button" className="icon danger" title="Remove line" aria-label="Remove line" onClick={() => dispatch({ type: 'removeItem', id: block.id, index: i })}>
							✕
						</button>
					</div>
				</div>
			))}
			<button
				type="button"
				className="add"
				onClick={() => {
					dispatch({ type: 'addItem', id: block.id });
					select(block.id, `items.${items.length}.label`);
				}}
			>
				+ Add line
			</button>
		</div>
	);
}
