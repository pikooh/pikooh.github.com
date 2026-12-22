import type { ReactNode } from 'react';
import { useEditor } from '../../state/EditorContext';
import { MASTHEAD_FIELDS, type Masthead, type Theme } from '../../state/model';
import { MASTHEAD_SUGGESTIONS, another, randomDate, randomIssue, randomPrice } from '../../state/suggestions';
import { Dice } from './Dice';
import { Field } from './Field';
import { NameChips } from './NameChips';
import { PaperSettings } from './PaperSettings';

/** The paper as a whole: layout settings and the masthead (shown when nothing is selected). */
export function PaperForm({ onInsertName }: { onInsertName: (key: string) => void }) {
	const { paper, dispatch } = useEditor();
	const set = (path: string) => (value: string) => dispatch({ type: 'setText', blockId: null, path, value });

	// Another name for the paper, to suit its style. The motto comes along, unless the DM wrote their own.
	const suggestName = () => {
		const { name, tagline } = paper.masthead;
		const options = MASTHEAD_SUGGESTIONS[paper.theme].filter((s) => s.name !== name);
		const pick = options[Math.floor(Math.random() * options.length)];
		const ownMotto =
			tagline.trim() !== '' && !Object.values(MASTHEAD_SUGGESTIONS).some((list) => list.some((s) => s.tagline === tagline));
		dispatch({ type: 'setMasthead', masthead: ownMotto ? { name: pick.name } : pick });
	};
	const reroll = (key: keyof Masthead, make: (theme: Theme) => string) => () =>
		dispatch({ type: 'setMasthead', masthead: { [key]: another(() => make(paper.theme), paper.masthead[key]) } });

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
					<h2>The paper</h2>
				</div>
			</header>
			<p className="muted">Click the lead story or any block on the paper to edit it here.</p>

			<h3>Layout</h3>
			<PaperSettings />

			<h3>Masthead</h3>
			<NameChips onInsert={onInsertName} />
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
		</>
	);
}
