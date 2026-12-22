import { useEditor } from '../../state/EditorContext';

/** "Editing / <title>" at the top of the edit pane, with ✕ back to the paper (unless it's the paper itself). */
export function PaneHeader({ title, closable = true }: { title: string; closable?: boolean }) {
	const { select } = useEditor();
	return (
		<header className="pane-header">
			<div>
				<span className="pane-kicker">Editing</span>
				<h2>{title}</h2>
			</div>
			{closable && (
				<button type="button" className="icon" title="Back to the paper (Esc)" aria-label="Close" onClick={() => select(null)}>
					✕
				</button>
			)}
		</header>
	);
}
