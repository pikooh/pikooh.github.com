import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './Picker.css';

export interface PickerItem {
	key: string;
	/** For the filter chips (see `groups`). */
	group?: string;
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
	/** Filter chips: [group, label]. Leave out for a single kind of thing. */
	groups?: [string, string][];
	onPick: (key: string) => void;
	onClose: () => void;
}

/**
 * A modal to browse and pick pre-made content: search, optional filter chips, and a grid of previews.
 * Uses a native <dialog>, so focus stays inside and Esc closes it. Rendered into <body>, so the styles of
 * wherever it was opened from (e.g. the edit pane's headings) don't leak into the previews.
 */
export function Picker({ title, hint, items, groups, onPick, onClose }: PickerProps) {
	const dialog = useRef<HTMLDialogElement>(null);
	const [query, setQuery] = useState('');
	const [group, setGroup] = useState<string | null>(null);

	useEffect(() => {
		const el = dialog.current!;
		el.showModal();
		return () => el.close();
	}, []);

	const shown = useMemo(() => {
		const words = query.toLowerCase().split(/\s+/).filter(Boolean);
		return items.filter((item) => (!group || item.group === group) && words.every((w) => item.text.toLowerCase().includes(w)));
	}, [items, query, group]);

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
						placeholder="Search…"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						autoFocus
					/>
					<button type="button" className="icon" aria-label="Close" title="Close (Esc)" onClick={onClose}>
						✕
					</button>
				</header>

				{groups && (
					<div className="picker-groups">
						<button type="button" className="chip" aria-pressed={group === null} onClick={() => setGroup(null)}>
							All
						</button>
						{groups.map(([key, label]) => (
							<button key={key} type="button" className="chip" aria-pressed={group === key} onClick={() => setGroup(key)}>
								{label}
							</button>
						))}
					</div>
				)}

				<div className="picker-grid">
					{shown.map((item) => (
						<button key={item.key} type="button" className={item.badge ? 'picker-card has-badge' : 'picker-card'} onClick={() => onPick(item.key)}>
							{item.badge && <span className="picker-badge">{item.badge}</span>}
							{item.content}
						</button>
					))}
					{shown.length === 0 && <p className="muted picker-empty">Nothing matches “{query}”.</p>}
				</div>
			</div>
		</dialog>,
		document.body,
	);
}
