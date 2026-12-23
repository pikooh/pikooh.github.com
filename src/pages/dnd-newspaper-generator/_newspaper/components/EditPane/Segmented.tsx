/**
 * A labelled row of buttons where one is pressed (Style, Columns, Frame, Print as...).
 * `inline` puts the label on the left (paper settings); otherwise it's above, like a text field.
 * Options are [value, button text, hover hint?].
 */
export function Segmented<T extends string | number>({
	label,
	value,
	options,
	onChange,
	inline,
}: {
	label: string;
	value: T;
	options: [T, string, string?][];
	onChange: (value: T) => void;
	inline?: boolean;
}) {
	return (
		<div className={inline ? 'setting-row' : 'pane-field'}>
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
