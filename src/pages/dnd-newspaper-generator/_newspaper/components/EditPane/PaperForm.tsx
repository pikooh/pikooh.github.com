import type { ReactNode } from 'react';
import { useEditor, usePaper } from '../../state/EditorContext';
import { MASTHEAD_FIELDS, type Masthead, type Theme } from '../../state/model';
import { another } from '../../state/random';
import { randomDate, randomIssue, randomPrice, suggestName } from '../../state/suggestions';
import { Dice } from './Dice';
import { Field } from './Field';
import { PaneHeader } from './PaneHeader';
import { NameChips } from './NameChips';
import { PaperSettings } from './PaperSettings';

/** The paper as a whole: layout settings and the masthead (shown when nothing is selected). */
export function PaperForm({ onInsertName }: { onInsertName: (key: string) => void }) {
	const paper = usePaper();
	const { dispatch } = useEditor();
	const rerollName = () => dispatch({ type: 'setMasthead', masthead: suggestName(paper.masthead, paper.theme) });
	const reroll = (key: keyof Masthead, make: (theme: Theme) => string) => () =>
		dispatch({ type: 'setMasthead', masthead: { [key]: another(() => make(paper.theme), paper.masthead[key]) } });

	const dice: Partial<Record<keyof Masthead, ReactNode>> = {
		name: <Dice title="Suggest another name" onClick={rerollName} />,
		issue: <Dice title="Random issue number" onClick={reroll('issue', randomIssue)} />,
		date: <Dice title="Random date" onClick={reroll('date', randomDate)} />,
		price: <Dice title="Random price" onClick={reroll('price', randomPrice)} />,
	};

	return (
		<>
			<PaneHeader title="The paper" closable={false} />
			<p className="muted">Click the lead story or any block on the paper to edit it here.</p>

			<h3 className="ornament">Layout</h3>
			<PaperSettings />

			<h3 className="ornament">Masthead</h3>
			<NameChips onInsert={onInsertName} />
			{MASTHEAD_FIELDS.map((f) => (
				<Field key={f.key} path={`masthead.${f.key}`} label={f.label} value={paper.masthead[f.key]} action={dice[f.key]} />
			))}
		</>
	);
}
