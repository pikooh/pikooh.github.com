import { useEffect, useRef, useState } from 'react';
import { useEditor, usePaper } from '../../state/EditorContext';
import { nextIssue } from '../../state/editions';
import { randomPaper } from '../../state/model';
import { deleteEdition, listEditions, loadEdition, saveEdition, type EditionInfo } from '../../state/storage';
import { useToast } from '../Toast/Toast';
import './Editions.css';

const MENU_ID = 'editions-menu';

function ago(ms: number) {
	const minutes = Math.round((Date.now() - ms) / 60000);
	if (minutes < 1) return 'just now';
	if (minutes < 60) return `${minutes} min ago`;
	const hours = Math.round(minutes / 60);
	if (hours < 24) return `${hours} h ago`;
	const days = Math.round(hours / 24);
	return days === 1 ? 'yesterday' : days < 14 ? `${days} days ago` : new Date(ms).toLocaleDateString();
}

/** Topbar button + menu: every paper saved in this browser, the next issue, a new edition. */
export function Editions() {
	const paper = usePaper();
	const { editionId, openEdition, startEdition, showRandom } = useEditor();
	const toast = useToast();
	const menu = useRef<HTMLDivElement>(null);
	const button = useRef<HTMLButtonElement>(null);
	const [editions, setEditions] = useState<EditionInfo[]>([]);
	const latest = useRef({ editionId, paper }); // for the listener below, which is added only once
	latest.current = { editionId, paper };

	// The menu is a native popover (closes on Esc and outside clicks); place it under the button.
	useEffect(() => {
		const el = menu.current!;
		const onToggle = (e: Event) => {
			if ((e as ToggleEvent).newState !== 'open') return;
			const r = button.current!.getBoundingClientRect();
			el.style.top = `${r.bottom + 6}px`;
			el.style.left = `${Math.max(8, Math.min(r.left, innerWidth - el.offsetWidth - 8))}px`;
			saveEdition(latest.current.editionId, latest.current.paper); // so the list is up to date
			setEditions(listEditions());
		};
		el.addEventListener('toggle', onToggle);
		return () => el.removeEventListener('toggle', onToggle);
	}, []);

	const close = () => menu.current?.hidePopover();

	const startNextIssue = () => {
		const next = nextIssue(paper);
		startEdition(next);
		close();
		toast(`${next.masthead.issue} started as a copy of the last issue. Swap the stories with 🎲 or Browse.`);
	};

	const startNew = () => {
		showRandom(randomPaper(nextIssue(paper)), 'new edition');
		close();
		toast('New edition started. The previous one is under “Editions”.');
	};

	const remove = (info: EditionInfo) => {
		const saved = loadEdition(info.id);
		deleteEdition(info.id);
		setEditions(listEditions());
		toast(`Deleted “${info.name}, ${info.issue}”.`, {
			action: saved ? { label: 'Undo', run: () => saveEdition(info.id, saved) } : undefined,
		});
	};

	return (
		<>
			<button ref={button} type="button" className="editions-toggle" popoverTarget={MENU_ID} title="Your editions">
				<span className="editions-toggle-label">Edition</span>
				<span className="editions-toggle-issue">{paper.masthead.issue || 'Untitled'}</span>
				<span aria-hidden="true">▾</span>
			</button>

			<div ref={menu} id={MENU_ID} popover="auto" className="editions-menu ui" onKeyDown={(e) => e.key === 'Escape' && e.stopPropagation()}>
				<header className="editions-header">
					<h2>Editions</h2>
					<p className="muted">Kept in this browser. “Save file” makes a backup you can share.</p>
				</header>
				<div className="editions-actions">
					<button type="button" className="primary" onClick={startNextIssue}>
						Next issue
					</button>
					<button type="button" onClick={startNew}>
						<span className="emoji" aria-hidden="true">🎲</span> New edition
					</button>
				</div>
				<ul className="editions-list">
					{editions.map((info) => {
						const current = info.id === editionId;
						return (
							<li key={info.id} className={current ? 'is-current' : undefined}>
								<button
									type="button"
									className="edition"
									disabled={current}
									onClick={() => {
										openEdition(info.id);
										close();
									}}
								>
									<span className="edition-name">{info.name || 'Untitled'}</span>
									<span className="edition-meta edition-issue-date">
										{info.issue && <span>{info.issue}</span>}
										{info.date && <span>{info.date}</span>}
									</span>
									{info.headline && <span className="edition-headline">{info.headline}</span>}
									<span className="edition-meta">{current ? 'Open now' : `Edited ${ago(info.updated)}`}</span>
								</button>
								{!current && (
									<button type="button" className="icon edition-delete" title="Delete this edition" aria-label="Delete this edition" onClick={() => remove(info)}>
										✕
									</button>
								)}
							</li>
						);
					})}
				</ul>
			</div>
		</>
	);
}
