import { useEditor } from '../../state/EditorContext';
import type { Overflow, PageSize } from '../../state/model';

function Setting<T extends string | number>({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: T;
	options: [T, string][];
	onChange: (v: T) => void;
}) {
	return (
		<div className="setting-row">
			<span className="pane-label">{label}</span>
			<div className="segmented" role="group" aria-label={label}>
				{options.map(([v, text]) => (
					<button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>
						{text}
					</button>
				))}
			</div>
		</div>
	);
}

/** Columns, print size and what happens when the content is longer than a page. */
export function PaperSettings() {
	const { paper, dispatch } = useEditor();
	return (
		<div className="settings">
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
