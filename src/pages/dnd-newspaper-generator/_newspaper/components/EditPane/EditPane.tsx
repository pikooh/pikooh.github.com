import { memo, useEffect, useRef } from 'react';
import { LEAD, useEditor, usePaper } from '../../state/EditorContext';
import { findBlock } from '../../state/model';
import { useEditSession } from '../../state/useEditSession';
import { BlockForm } from './BlockForm';
import { setFieldValue } from './Field';
import { LeadForm } from './LeadForm';
import { PaperForm } from './PaperForm';
import './EditPane.css';

type TextField = HTMLInputElement | HTMLTextAreaElement;

/**
 * Scrolls the pane so the field is in view. On wide screens the pane stays put while the page
 * scrolls (position: sticky), so only the pane itself should scroll: scrollIntoView could move the
 * whole page too (some browsers do). On small screens the pane is part of the page, so the page scrolls.
 */
function scrollIntoPane(pane: HTMLElement, field: TextField) {
	if (getComputedStyle(pane).position !== 'sticky') {
		field.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
		return;
	}
	const f = field.getBoundingClientRect();
	const p = pane.getBoundingClientRect();
	const margin = 16;
	// Below the visible part: scroll down, but not so far that the field's top goes out of view.
	if (f.bottom > p.bottom) pane.scrollBy({ top: Math.min(f.bottom - p.bottom + margin, f.top - p.top - margin), behavior: 'smooth' });
	else if (f.top < p.top) pane.scrollBy({ top: f.top - p.top - margin, behavior: 'smooth' });
}

/** Right column: edits the selected block, the lead story, or the paper itself when nothing is selected. */
export const EditPane = memo(function EditPane() {
	const paper = usePaper();
	const { selectedId, focusRequest } = useEditor();
	const session = useEditSession();
	const paneRef = useRef<HTMLElement>(null);
	const lastField = useRef<TextField | null>(null);
	const block = findBlock(paper, selectedId)?.block;

	// Focus the field that was clicked on the paper.
	useEffect(() => {
		if (!focusRequest) return;
		const field = paneRef.current?.querySelector<TextField>(`[data-path="${CSS.escape(focusRequest.path)}"]`);
		if (!field) return;
		field.focus({ preventScroll: true });
		scrollIntoPane(paneRef.current!, field);
		field.setSelectionRange(field.value.length, field.value.length);
	}, [focusRequest]);

	/** Inserts [KEY] at the caret of the last focused field (or the first field). */
	const insertName = (key: string) => {
		const field = lastField.current?.isConnected ? lastField.current : paneRef.current?.querySelector<TextField>('[data-path]');
		if (!field?.dataset.path) return;
		const token = `[${key}]`;
		const start = field.selectionStart ?? field.value.length;
		const end = field.selectionEnd ?? start;
		field.focus();
		setFieldValue(field, field.value.slice(0, start) + token + field.value.slice(end));
		field.setSelectionRange(start + token.length, start + token.length);
	};

	return (
		<aside
			ref={paneRef}
			className="edit-pane ui"
			aria-label="Edit"
			onFocus={(e) => {
				if ((e.target as HTMLElement).matches('[data-path]')) lastField.current = e.target as TextField;
				session.onFocus();
			}}
			onBlur={session.onBlur}
		>
			{selectedId === LEAD ? (
				<LeadForm onInsertName={insertName} />
			) : block ? (
				<BlockForm key={block.id} block={block} onInsertName={insertName} />
			) : (
				<PaperForm onInsertName={insertName} />
			)}
		</aside>
	);
});
