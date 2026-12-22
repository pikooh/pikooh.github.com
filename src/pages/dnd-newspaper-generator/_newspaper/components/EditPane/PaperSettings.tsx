import { useEditor, usePaper } from '../../state/EditorContext';
import { THEMES, type Overflow, type PageSize, type Theme } from '../../state/model';
import { restyleMasthead } from '../../state/suggestions';
import { useToast } from '../Toast/Toast';
import { Segmented } from './Segmented';

/** Style, columns, print size and what happens when the content is longer than a page. */
export function PaperSettings() {
	const paper = usePaper();
	const { dispatch } = useEditor();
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
			<Segmented<Theme>
				inline
				label="Style"
				value={paper.theme}
				options={THEMES.map((t) => [t.id, t.label, t.hint])}
				onChange={setTheme}
			/>
			<Segmented<2 | 3>
				inline
				label="Columns"
				value={paper.columnCount}
				options={[[2, '2'], [3, '3']]}
				onChange={(columnCount) => dispatch({ type: 'setSetting', columnCount })}
			/>
			<Segmented<PageSize>
				inline
				label="Print size"
				value={paper.pageSize}
				options={[['a4', 'A4'], ['letter', 'Letter']]}
				onChange={(pageSize) => dispatch({ type: 'setSetting', pageSize })}
			/>
			<Segmented<Overflow>
				inline
				label="Too long?"
				value={paper.overflow}
				options={[['pages', 'New page'], ['shrink', 'Shrink to fit']]}
				onChange={(overflow) => dispatch({ type: 'setSetting', overflow })}
			/>
		</div>
	);
}
