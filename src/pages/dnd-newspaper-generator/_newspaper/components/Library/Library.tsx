import { useDraggable } from '@dnd-kit/core';
import { useState, type ReactNode } from 'react';
import { useEditor } from '../../state/EditorContext';
import { BLANKS, BLOCKS, BLOCK_TYPES, LEADS, TYPE_LABELS, materialize, type BlockType, type Template } from '../../state/model';
import { useToast } from '../Toast/Toast';
import './Library.css';

type Filter = 'all' | 'lead' | BlockType;
const FILTERS: [Filter, string][] = [
	['all', 'All'],
	['lead', 'Lead stories'],
	...BLOCK_TYPES.filter((t) => BLOCKS.some((b) => b.type === t)).map((t): [Filter, string] => [t, TYPE_LABELS[t] + 's']),
];

const snippet = (text = '', max = 90) => (text.length > max ? text.slice(0, max).trimEnd() + '…' : text);

/** Adds a template to the emptiest column and opens it for editing. */
function useAddTemplate() {
	const { dispatch, select } = useEditor();
	return (tpl: Template) => {
		const block = materialize(tpl);
		dispatch({ type: 'addBlock', block });
		select(block.id, tpl.title ? undefined : 'title');
	};
}

/** Something from the library that can be dragged onto the paper, or clicked to add. */
function DraggableTemplate({ id, template, className, title, children }: { id: string; template: Template; className: string; title: string; children: ReactNode }) {
	const add = useAddTemplate();
	const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id, data: { kind: 'template', template } });
	return (
		<button
			ref={setNodeRef}
			type="button"
			className={`${className}${isDragging ? ' is-dragging' : ''}`}
			title={title}
			{...attributes}
			{...listeners}
			onClick={() => add(template)}
		>
			{children}
		</button>
	);
}

/** Pre-made content: lead stories (click to use) and blocks (drag or click to add). */
export function Library() {
	const { dispatch, select } = useEditor();
	const toast = useToast();
	const [filter, setFilter] = useState<Filter>('all');

	return (
		<section className="panel library" aria-label="Library">
			<h2 className="ornament">Library</h2>
			<p className="muted">Drag onto the page, or click to add.</p>

			<div className="library-chips">
				{FILTERS.map(([key, text]) => (
					<button key={key} type="button" className="chip" aria-pressed={filter === key} onClick={() => setFilter(key)}>
						{text}
					</button>
				))}
			</div>

			<div className="library-chips">
				<span className="library-chips-label">New blank:</span>
				{BLOCK_TYPES.map((t) => (
					<DraggableTemplate key={t} id={`blank:${t}`} template={BLANKS[t]} className="chip blank" title={`Drag or click to add an empty ${TYPE_LABELS[t].toLowerCase()}`}>
						{TYPE_LABELS[t]}
					</DraggableTemplate>
				))}
			</div>

			<div className="library-cards">
				{(filter === 'all' || filter === 'lead') &&
					LEADS.map((lead, i) => (
						<button
							key={`lead-${i}`}
							type="button"
							className="card card--lead"
							title="Click to use as the front-page story"
							onClick={() => {
								dispatch({ type: 'setLead', lead });
								select(null);
								toast('Lead story replaced.', { undo: true });
							}}
						>
							<span className="card-type">Lead story</span>
							<strong>{lead.headline}</strong>
							<span className="card-snippet">{snippet(lead.subhead)}</span>
						</button>
					))}
				{BLOCKS.map((tpl, i) =>
					filter === 'all' || filter === tpl.type ? (
						<DraggableTemplate key={i} id={`tpl:${i}`} template={tpl} className={`card card--${tpl.type}`} title="Drag onto the page, or click to add">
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
