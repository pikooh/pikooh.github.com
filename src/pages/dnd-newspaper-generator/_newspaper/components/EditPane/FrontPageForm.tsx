import type { ReactNode } from 'react';
import { useEditor } from '../../state/EditorContext';
import { LEAD_FIELDS, MASTHEAD_FIELDS, type Masthead } from '../../state/model';
import { MASTHEAD_SUGGESTIONS, another, randomDate, randomIssue, randomPrice } from '../../state/suggestions';
import { Field } from './Field';
import { NameChips } from './NameChips';

/** Edits the masthead and the lead story (shown when no block is selected). */
export function FrontPageForm({ onInsertName }: { onInsertName: (key: string) => void }) {
	const { paper, dispatch } = useEditor();
	const set = (path: string) => (value: string) => dispatch({ type: 'setText', blockId: null, path, value });

	// Another name for the paper. The motto comes along, unless the DM wrote their own.
	const suggestName = () => {
		const { name, tagline } = paper.masthead;
		const options = MASTHEAD_SUGGESTIONS.filter((s) => s.name !== name);
		const pick = options[Math.floor(Math.random() * options.length)];
		const ownMotto = tagline.trim() !== '' && !MASTHEAD_SUGGESTIONS.some((s) => s.tagline === tagline);
		dispatch({ type: 'setMasthead', masthead: ownMotto ? { name: pick.name } : pick });
	};
	const reroll = (key: keyof Masthead, make: () => string) => () =>
		dispatch({ type: 'setMasthead', masthead: { [key]: another(make, paper.masthead[key]) } });

	const dice: Partial<Record<keyof Masthead, ReactNode>> = {
		name: <Dice title="Suggest another name" onClick={suggestName} />,
		issue: <Dice title="Random issue number" onClick={reroll('issue', randomIssue)} />,
		date: <Dice title="Random date" onClick={reroll('date', randomDate)} />,
		price: <Dice title="Random price" onClick={reroll('price', randomPrice)} />,
	};

	return (
		<>
			<header className="pane-header">
				<div>
					<span className="pane-kicker">Editing</span>
					<h2>Front page</h2>
				</div>
			</header>
			<p className="muted">Click any block on the paper to edit it here. Pick a lead story from the library to replace this one.</p>
			<NameChips onInsert={onInsertName} />

			<h3>Masthead</h3>
			{MASTHEAD_FIELDS.map((f) => (
				<Field
					key={f.key}
					path={`masthead.${f.key}`}
					label={f.label}
					value={paper.masthead[f.key]}
					action={dice[f.key]}
					onChange={set(`masthead.${f.key}`)}
				/>
			))}

			<h3>Lead story</h3>
			{LEAD_FIELDS.map((f) => (
				<Field
					key={f.key}
					path={`lead.${f.key}`}
					label={f.label}
					value={paper.lead[f.key]}
					multiline={f.multiline}
					tall={f.tall}
					onChange={set(`lead.${f.key}`)}
				/>
			))}
		</>
	);
}

function Dice({ title, onClick }: { title: string; onClick: () => void }) {
	return (
		<button type="button" className="icon field-action" title={title} aria-label={title} onClick={onClick}>
			🎲
		</button>
	);
}
