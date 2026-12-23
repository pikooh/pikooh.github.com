import { usePaper } from '../../state/EditorContext';

/** Buttons that insert a [NAME] placeholder at the cursor of the last focused field. */
export function NameChips({ onInsert }: { onInsert: (key: string) => void }) {
	const paper = usePaper();
	const keys = [...new Set(paper.names.map((n) => n.key.trim()).filter(Boolean))]; // each name once
	return (
		<div className="name-chips">
			<span className="name-chips-label">Insert name:</span>
			{keys.map((key) => (
				<button
					key={key}
					type="button"
					className="chip"
					// Keep the caret in the text field while clicking.
					onMouseDown={(e) => e.preventDefault()}
					onClick={() => onInsert(key)}
				>
					[{key}]
				</button>
			))}
			{keys.length === 0 && <span className="muted">add names under "Names"</span>}
		</div>
	);
}
