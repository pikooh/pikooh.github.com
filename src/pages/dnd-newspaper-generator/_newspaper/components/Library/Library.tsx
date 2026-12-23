import { useDraggable } from '@dnd-kit/core';
import { useState, type ReactNode } from 'react';
import { BLANKS, BLOCKS, BLOCK_TYPES, TYPE_LABELS, TYPE_PLURALS, type BlockType, type Template } from '../../state/model';
import { useBlockActions } from '../../state/useBlockActions';
import './Library.css';

type Filter = 'all' | BlockType;
/** Types that have pre-made content. */
const TEMPLATE_TYPES = BLOCK_TYPES.filter((t) => BLOCKS.some((b) => b.type === t));
const FILTERS: [Filter, string][] = [
	['all', 'All'],
	...TEMPLATE_TYPES.map((t): [Filter, string] => [t, TYPE_PLURALS[t]]),
];

const snippet = (text = '', max = 60) => (text.length > max ? text.slice(0, max).trimEnd() + '...' : text);

/** Something from the library that can be dragged onto the paper, or clicked to add. */
function DraggableTemplate({
	id,
	template,
	className,
	title,
	onAdd,
	children,
}: {
	id: string;
	template: Template;
	className: string;
	title: string;
	onAdd: (template: Template) => void;
	children: ReactNode;
}) {
	const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id, data: { kind: 'template', template } });
	return (
		<button
			ref={setNodeRef}
			type="button"
			className={`${className}${isDragging ? ' is-dragging' : ''}`}
			title={title}
			{...attributes}
			{...listeners}
			onClick={() => onAdd(template)}
		>
			{children}
		</button>
	);
}

/** Pre-made blocks: drag onto the paper, or click to add. (Lead stories are picked in the lead story's pane.) */
export function Library() {
	const [filter, setFilter] = useState<Filter>('all');
	const { add } = useBlockActions(); // click to add: at the end of the emptiest column

	return (
		<section className="panel library" aria-label="Library">
			<h2 className="ornament">Library</h2>
			<p className="muted">Drag onto the page, or click to add.</p>

			<div className="library-chips">
				<span className="library-chips-label">Blank</span>
				{BLOCK_TYPES.map((t) => (
					<DraggableTemplate key={t} id={`blank:${t}`} template={BLANKS[t]} onAdd={add} className="chip blank" title={`Drag or click to add an empty ${TYPE_LABELS[t].toLowerCase()}`}>
						{TYPE_LABELS[t]}
					</DraggableTemplate>
				))}
			</div>

			<div className="library-chips">
				<span className="library-chips-label">Ready-made</span>
				{FILTERS.map(([key, text]) => (
					<button key={key} type="button" className="chip" aria-pressed={filter === key} onClick={() => setFilter(key)}>
						{text}
					</button>
				))}
			</div>
			<div className="library-cards">
				{BLOCKS.map((tpl, i) =>
					filter === 'all' || filter === tpl.type ? (
						<DraggableTemplate key={i} id={`tpl:${i}`} template={tpl} onAdd={add} className="card" title="Drag onto the page, or click to add">
							<span className="card-type">{TYPE_LABELS[tpl.type]}</span>
							<strong>{tpl.title}</strong>
							<span className="card-snippet">{snippet(tpl.body ?? tpl.items?.map((it) => it.label).join(' · '))}</span>
						</DraggableTemplate>
					) : null,
				)}
			</div>
		</section>
	);
}
