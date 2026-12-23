import { useDraggable } from '@dnd-kit/core';
import { memo, type HTMLAttributes, type Ref } from 'react';
import { useEditor } from '../../state/EditorContext';
import { FIELDS, TYPE_LABELS, type Block, type FieldKey } from '../../state/model';
import { useBlockActions } from '../../state/useBlockActions';
import { pasteShortcut } from '../ImagePicker/ImagePicker';
import { NamedText } from '../NamedText/NamedText';
import './Block.css';

interface ViewProps extends HTMLAttributes<HTMLElement> {
	block: Block;
	ref?: Ref<HTMLElement>;
}

/** How a block looks on the paper. Pure rendering; also used for the drag preview. `children` go first (controls). */
export function BlockView({ block, className = '', ref, children, ...rest }: ViewProps) {
	const items = (block.items ?? [])
		.map((item, i) => ({ item, i }))
		.filter(({ item }) => item.label.trim() || item.text.trim());
	const has = (key: FieldKey) => !!block[key]?.trim();
	const isImage = block.type === 'image';
	const isSpace = block.type === 'space';
	const isEmpty = !isImage && !isSpace && !(['kicker', 'title', 'body', 'footer'] as const).some(has) && items.length === 0;
	const field = (key: FieldKey, as: 'p' | 'h3') =>
		has(key) && <NamedText as={as} className={key} field={key} text={block[key]!} dropCap={key === 'body' && block.type === 'article'} />;

	return (
		<article ref={ref} className={`block block--${block.type} variant--${block.variant} ${className}`} {...rest}>
			{children}
			{isEmpty && <p className="empty-hint editor-only">Empty {TYPE_LABELS[block.type].toLowerCase()}: click to edit</p>}
			{field('kicker', 'p')}
			{isImage &&
				(block.image ? (
					<img
						className={`photo tone--${block.tone ?? 'greyscale'}`}
						src={block.image.src}
						width={block.image.w}
						height={block.image.h}
						alt={block.title || 'Illustration'}
						draggable={false}
					/>
				) : (
					<div className="photo-placeholder editor-only">
						<span aria-hidden="true">🖼</span>
						Drop an image here, paste it ({pasteShortcut}) or upload it in the edit pane
					</div>
				))}
			{field('title', isImage || isSpace ? 'p' : 'h3')}
			{isSpace && (
				// Left blank on purpose. The hint only shows in the editor, never in print or image export.
				<div className="space" style={{ height: block.height }}>
					<span className="space-hint editor-only">Empty space (stays blank when printed)</span>
				</div>
			)}
			{field('body', 'p')}
			{items.length > 0 && (
				<dl className="items">
					{items.map(({ item, i }) => (
						<div className="item" key={i}>
							<NamedText as="dt" field={`items.${i}.label`} text={item.label} />
							<NamedText as="dd" field={`items.${i}.text`} text={item.text} />
						</div>
					))}
				</dl>
			)}
			{field('footer', 'p')}
		</article>
	);
}

/** A block on the paper: click to edit, drag to move. (Columns are the drop targets, see Sheet.) */
export const PaperBlock = memo(function PaperBlock({ block }: { block: Block }) {
	const { selectedId, select } = useEditor();
	const { remove } = useBlockActions();
	const drag = useDraggable({ id: block.id, data: { kind: 'block', blockId: block.id } });

	const open = (target: EventTarget | null) => {
		const path = (target as HTMLElement | null)?.closest<HTMLElement>('[data-field]')?.dataset.field;
		select(block.id, path ?? FIELDS[block.type][0].key);
	};

	return (
		<BlockView
			ref={drag.setNodeRef}
			block={block}
			className={[block.id === selectedId && 'is-selected', drag.isDragging && 'is-drag-source'].filter(Boolean).join(' ')}
			data-block-id={block.id}
			{...drag.attributes}
			{...drag.listeners}
			aria-label={`${TYPE_LABELS[block.type]}: ${block.title || 'empty'}. Press Enter to edit.`}
			onClick={(e) => open(e.target)}
			onKeyDown={(e) => {
				if (e.key === 'Enter') open(null);
			}}
		>
			<button
				type="button"
				className="block-remove editor-only"
				title="Remove"
				aria-label={`Remove ${TYPE_LABELS[block.type].toLowerCase()}`}
				// Keep the press away from the block: no drag, no select.
				onMouseDown={(e) => e.stopPropagation()}
				onTouchStart={(e) => e.stopPropagation()}
				onKeyDown={(e) => e.stopPropagation()}
				onClick={(e) => {
					e.stopPropagation();
					remove(block);
				}}
			>
				✕
			</button>
		</BlockView>
	);
});
