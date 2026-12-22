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
			<h2 className="ornament">Names</h2>
			<p className="muted">
				Write <code>[TOWN]</code> (or any name below) in any text. Change it here and the whole paper updates.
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
							onChange={(e) => dispatch({ type: 'setName', index: i, part: 'key', value: cleanKey(e.target.value) })}
						/>
						<span className="bracket">]</span>
						<input
							className="name-value"
							value={n.value}
							placeholder="value"
							aria-label={`Value for [${n.key}]`}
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
