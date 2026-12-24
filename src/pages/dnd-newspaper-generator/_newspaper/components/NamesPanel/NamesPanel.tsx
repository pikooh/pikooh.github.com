import { useEditor, usePaper } from '../../state/EditorContext';
import { cleanKey } from '../../state/model';
import { useEditSession } from '../../state/useEditSession';
import './NamesPanel.css';

/** The list of [NAME] placeholders and their values. */
export function NamesPanel() {
	const paper = usePaper();
	const { dispatch } = useEditor();
	const session = useEditSession();

	return (
		<section className="panel names-panel" aria-label="Names" {...session}>
			<h2>Names</h2>
			<p className="muted">
				Use <code>[TOWN]</code> in any text, and fill it in here.
			</p>
			<div className="names">
				{paper.names.map((n, i) => (
					<div className="name-row" key={i}>
						<span className="bracket">[</span>
						<input
							className="name-key"
							value={n.key}
							placeholder="NAME"
							aria-label="Placeholder"
							autoComplete="off"
							autoFocus={!n.key && i === paper.names.length - 1}
							onChange={(e) => {
								// cleanKey upper-cases what you type (and drops characters it doesn't allow), which makes
								// React put the cursor at the end; put it back where it was (e.g. when fixing a letter in
								// the middle), counting only the characters before it that were kept.
								const input = e.target;
								const cursor = cleanKey(input.value.slice(0, input.selectionStart ?? input.value.length)).length;
								dispatch({ type: 'setName', index: i, part: 'key', value: cleanKey(input.value) });
								requestAnimationFrame(() => input.setSelectionRange(cursor, cursor));
							}}
						/>
						<span className="bracket">]</span>
						<input
							className="name-value"
							value={n.value}
							placeholder="value"
							aria-label={`Value for [${n.key}]`}
							data-name-key={n.key.trim()} // for "fill in" in Quality Control
							autoComplete="off"
							onChange={(e) => dispatch({ type: 'setName', index: i, part: 'value', value: e.target.value })}
						/>
						<button
							type="button"
							className="icon name-remove"
							title="Remove name"
							aria-label="Remove name"
							onClick={() => dispatch({ type: 'removeName', index: i })}
						>
							✕
						</button>
					</div>
				))}
			</div>
			<button type="button" className="add" onClick={() => dispatch({ type: 'addName' })}>
				+ Add name
			</button>
		</section>
	);
}
