import { useEditor, usePaper } from '../../state/EditorContext';
import { LEADS, LEAD_FIELDS } from '../../state/model';
import { pickOther } from '../../state/random';
import { leadItems } from '../Picker/items';
import { Field } from './Field';
import { NameChips } from './NameChips';
import { PaneHeader } from './PaneHeader';
import { ReplaceActions } from './ReplaceActions';

/** Edits the lead story at the top of page 1. */
export function LeadForm({ onInsertName }: { onInsertName: (key: string) => void }) {
	const paper = usePaper();
	const { dispatch } = useEditor();
	const replaceLead = (key: string | null) => {
		const lead = key === null ? pickOther(LEADS, (l) => l.headline === paper.lead.headline) : LEADS[Number(key)];
		dispatch({ type: 'setLead', lead });
	};

	return (
		<>
			<PaneHeader title="Lead story" />
			<div className="pane-actions">
				<ReplaceActions
					what="Lead story"
					pickerTitle="Choose a lead story"
					pickerHint="Replaces the current lead story. You can still edit every word afterwards."
					items={() => leadItems(paper.theme, paper.lead)}
					onReplace={replaceLead}
				/>
			</div>

			<NameChips onInsert={onInsertName} />
			{LEAD_FIELDS.map((f) => (
				<Field key={f.key} path={`lead.${f.key}`} label={f.label} value={paper.lead[f.key]} multiline={f.multiline} tall={f.tall} />
			))}
		</>
	);
}
