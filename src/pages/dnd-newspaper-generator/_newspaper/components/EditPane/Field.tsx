import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type TextareaHTMLAttributes } from 'react';

interface FieldProps {
	/** Path of the value in the block or paper, e.g. "title" or "lead.body". Also used to focus the field. */
	path: string;
	label: string;
	value: string;
	multiline?: boolean;
	tall?: boolean;
	/** A small button shown inside the field, on the right (e.g. 🎲). */
	action?: ReactNode;
	onChange: (value: string) => void;
}

/**
 * A labelled text input; multiline fields grow with their content.
 *
 * While focused, the field owns its text (a local draft), so a re-render can never overwrite
 * characters that were just typed. Outside changes (undo, another field) arrive when it isn't focused.
 * To change a focused field programmatically, use `setFieldValue`.
 */
export function Field({ path, label, value, multiline, tall, action, onChange }: FieldProps) {
	const id = `field-${path.replace(/\./g, '-')}`;
	const [draft, setDraft] = useState(value);
	const focused = useRef(false);
	useEffect(() => {
		if (!focused.current) setDraft(value);
	}, [value]);

	const props = {
		id,
		'data-path': path,
		value: draft,
		onFocus: () => (focused.current = true),
		onBlur: () => {
			focused.current = false;
			setDraft(value);
		},
		onChange: (e: { target: { value: string } }) => {
			setDraft(e.target.value);
			onChange(e.target.value);
		},
	};

	return (
		<div className="pane-field">
			<label htmlFor={id}>{label}</label>
			<div className={action ? 'pane-field-control has-action' : 'pane-field-control'}>
				{multiline ? <AutoTextarea {...props} className={tall ? 'tall' : undefined} /> : <input {...props} type="text" autoComplete="off" />}
				{action}
			</div>
		</div>
	);
}

/** Sets a field's text the way typing would (so React's onChange runs). */
export function setFieldValue(field: HTMLInputElement | HTMLTextAreaElement, value: string) {
	const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
	Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(field, value);
	field.dispatchEvent(new Event('input', { bubbles: true }));
}

function AutoTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement> & { 'data-path': string }) {
	const ref = useRef<HTMLTextAreaElement>(null);
	useLayoutEffect(() => {
		const el = ref.current!;
		el.style.height = 'auto';
		el.style.height = `${el.scrollHeight + 2}px`;
	}, [props.value]);
	return <textarea ref={ref} rows={1} {...props} />;
}
