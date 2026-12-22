import { useDraggable } from '@dnd-kit/core';
import { useState, type ReactNode } from 'react';
import { useEditor } from '../../state/EditorContext';
import { BLANKS, BLOCKS, BLOCK_TYPES, TYPE_LABELS, TYPE_PLURALS, materialize, type BlockType, type Template } from '../../state/model';
import { blockItems } from '../Picker/items';
import { Picker } from '../Picker/Picker';
import { useToast } from '../Toast/Toast';
import './Library.css';

type Filter = 'all' | BlockType;
/** Types that have pre-made content. */
const TEMPLATE_TYPES = BLOCK_TYPES.filter((t) => BLOCKS.some((b) => b.type === t));
const FILTERS: [Filter, string][] = [
	['all', 'All'],
	...TEMPLATE_TYPES.map((t): [Filter, string] => [t, TYPE_PLURALS[t]]),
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

/** Pre-made blocks: drag onto the paper, or click to add. (Lead stories are picked in the lead story's pane.) */
export function Library() {
	const { paper } = useEditor();
	const add = useAddTemplate();
	const toast = useToast();
	const [filter, setFilter] = useState<Filter>('all');
	const [browsing, setBrowsing] = useState(false);
	const onPaper = new Set(paper.columns.flat().map((b) => b.title));

	return (
		<section className="panel library" aria-label="Library">
			<h2 className="ornament">Library</h2>
			<p className="muted">Drag onto the page, or click to add.</p>
			<button type="button" className="library-browse" onClick={() => setBrowsing(true)}>
				Browse all, with previews…
			</button>
			{browsing && (
				<Picker
					title="The archive"
					hint="Everything pre-made. Click one to add it to the paper (in the emptiest column)."
					items={blockItems(paper.theme, undefined, (t) => (onPaper.has(t.title) ? 'On the paper' : undefined))}
					groups={TEMPLATE_TYPES.map((t) => [t, TYPE_PLURALS[t]])}
					onClose={() => setBrowsing(false)}
					onPick={(key) => {
						setBrowsing(false);
						const tpl = BLOCKS[Number(key)];
						add(tpl);
						toast(`${TYPE_LABELS[tpl.type]} added.`, { undo: true });
					}}
				/>
			)}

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
