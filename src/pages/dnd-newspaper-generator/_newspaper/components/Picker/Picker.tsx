import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { usePaper } from '../../state/EditorContext';
import { PaperView } from '../../state/PaperView';
import './Picker.css';

export interface PickerItem {
	key: string;
	/** Everything the search box should match. */
	text: string;
	/** A small label on the card, e.g. "In use". */
	badge?: string;
	/** The card's content (a preview of what will be placed). */
	content: ReactNode;
}

interface PickerProps {
	title: string;
	hint?: string;
	items: PickerItem[];
	onPick: (key: string) => void;
	onClose: () => void;
}

/**
 * A modal to browse and pick pre-made content: a search box and a grid of previews.
 * Uses a native <dialog>, so focus stays inside and Esc closes it. Rendered into <body>, so the styles of
 * wherever it was opened from (e.g. the edit pane's headings) don't leak into the previews.
 */
export function Picker({ title, hint, items, onPick, onClose }: PickerProps) {
	const dialog = useRef<HTMLDialogElement>(null);
	const [query, setQuery] = useState('');
	const paper = usePaper();

	useEffect(() => {
		const el = dialog.current!;
		el.showModal();
		return () => el.close();
	}, []);

	const shown = useMemo(() => {
		const words = query.toLowerCase().split(/\s+/).filter(Boolean);
		return items.filter((item) => words.every((w) => item.text.toLowerCase().includes(w)));
	}, [items, query]);

	return createPortal(
		<dialog
			ref={dialog}
			className="picker ui"
			aria-label={title}
			onCancel={(e) => {
				e.preventDefault(); // we close by unmounting
				onClose();
			}}
			onKeyDown={(e) => {
				if (e.key === 'Escape') e.stopPropagation(); // don't also trigger the editor's Esc (deselect)
			}}
			onClick={(e) => {
				if (e.target === e.currentTarget) onClose(); // click on the backdrop
			}}
		>
			<div className="picker-inner">
				<header className="picker-header">
					<div className="picker-title">
						<h2>{title}</h2>
						{hint && <p className="muted">{hint}</p>}
					</div>
					<input
						type="search"
						className="picker-search"
						placeholder="Search..."
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						autoFocus
					/>
					<button type="button" className="icon" aria-label="Close" title="Close (Esc)" onClick={onClose}>
						✕
					</button>
				</header>

				<div className="picker-grid">
					{/* The previews fill in names like [TOWN] from the paper being edited. */}
					<PaperView paper={paper}>
						{shown.map((item) => (
							<button key={item.key} type="button" className={item.badge ? 'picker-card has-badge' : 'picker-card'} onClick={() => onPick(item.key)}>
								{item.badge && <span className="badge picker-badge">{item.badge}</span>}
								{item.content}
							</button>
						))}
					</PaperView>
					{shown.length === 0 && <p className="muted picker-empty">Nothing matches "{query}".</p>}
				</div>
			</div>
		</dialog>,
		document.body,
	);
}
