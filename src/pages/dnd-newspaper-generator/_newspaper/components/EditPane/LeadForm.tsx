import { useState } from 'react';
import { useEditor } from '../../state/EditorContext';
import { LEADS, LEAD_FIELDS } from '../../state/model';
import { leadItems } from '../Picker/items';
import { Picker } from '../Picker/Picker';
import { useToast } from '../Toast/Toast';
import { Field } from './Field';
import { NameChips } from './NameChips';

/** Edits the lead story at the top of page 1. */
export function LeadForm({ onInsertName }: { onInsertName: (key: string) => void }) {
	const { paper, dispatch, select } = useEditor();
	const toast = useToast();
	const [browsing, setBrowsing] = useState(false);
	const set = (path: string) => (value: string) => dispatch({ type: 'setText', blockId: null, path, value });

	const randomLead = () => {
		const options = LEADS.filter((l) => l.headline !== paper.lead.headline);
		dispatch({ type: 'setLead', lead: options[Math.floor(Math.random() * options.length)] });
		toast('Lead story replaced.', { undo: true });
	};

	return (
		<>
			<header className="pane-header">
				<div>
					<span className="pane-kicker">Editing</span>
					<h2>Lead story</h2>
				</div>
				<button type="button" className="icon" title="Back to the paper (Esc)" aria-label="Close" onClick={() => select(null)}>
					✕
				</button>
			</header>

			<div className="pane-actions">
				<button type="button" onClick={randomLead}>
					🎲 Random
				</button>
				<button type="button" onClick={() => setBrowsing(true)}>
					Browse…
				</button>
			</div>
			{browsing && (
				<Picker
					title="Choose a lead story"
					hint="Replaces the current lead story. You can still edit every word afterwards."
					items={leadItems(paper.theme, paper.lead)}
					onClose={() => setBrowsing(false)}
					onPick={(key) => {
						setBrowsing(false);
						dispatch({ type: 'setLead', lead: LEADS[Number(key)] });
						toast('Lead story replaced.', { undo: true });
					}}
				/>
			)}

			<NameChips onInsert={onInsertName} />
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
