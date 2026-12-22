import { useEditor } from '../../state/EditorContext';
import { restyleMasthead } from '../../state/suggestions';
import { useToast } from '../Toast/Toast';
import { THEMES, type Overflow, type PageSize, type Theme } from '../../state/model';

function Setting<T extends string | number>({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: T;
	options: [T, string, string?][];
	onChange: (v: T) => void;
}) {
	return (
		<div className="setting-row">
			<span className="pane-label">{label}</span>
			<div className="segmented" role="group" aria-label={label}>
				{options.map(([v, text, hint]) => (
					<button key={v} type="button" title={hint} aria-pressed={v === value} onClick={() => onChange(v)}>
						{text}
					</button>
				))}
			</div>
		</div>
	);
}

/** Style, columns, print size and what happens when the content is longer than a page. */
export function PaperSettings() {
	const { paper, dispatch } = useEditor();
	const toast = useToast();

	// A new style, and a masthead to match (only what still came from the 🎲; see restyleMasthead).
	const setTheme = (theme: Theme) => {
		if (theme === paper.theme) return;
		dispatch({ type: 'setSetting', theme });
		const masthead = restyleMasthead(paper.masthead, theme);
		if (!masthead) return;
		dispatch({ type: 'setMasthead', masthead });
		const what = [masthead.name && 'name', masthead.price && 'price', masthead.date && 'date'].filter(Boolean).join(', ');
		toast(`Masthead ${what} changed to suit the style.`, { undo: true });
	};

	return (
		<div className="settings">
			<Setting<Theme>
				label="Style"
				value={paper.theme}
				options={THEMES.map((t) => [t.id, t.label, t.hint])}
				onChange={setTheme}
			/>
			<Setting<2 | 3>
				label="Columns"
				value={paper.columnCount}
				options={[[2, '2'], [3, '3']]}
				onChange={(columnCount) => dispatch({ type: 'setSetting', columnCount })}
			/>
			<Setting<PageSize>
				label="Print size"
				value={paper.pageSize}
				options={[['a4', 'A4'], ['letter', 'Letter']]}
				onChange={(pageSize) => dispatch({ type: 'setSetting', pageSize })}
			/>
			<Setting<Overflow>
				label="Too long?"
				value={paper.overflow}
				options={[['pages', 'New page'], ['shrink', 'Shrink to fit']]}
				onChange={(overflow) => dispatch({ type: 'setSetting', overflow })}
			/>
		</div>
	);
}
