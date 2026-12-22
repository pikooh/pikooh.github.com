import { useRef, useState } from 'react';
import { exportPages } from '../../App/exportImage';
import { useEditor } from '../../state/EditorContext';
import { PAGES } from '../../state/model';
import { findUnfilled } from '../../state/names';
import { downloadPaper, fileBaseName, readPaperFile } from '../../state/storage';
import { randomEdition } from '../../state/suggestions';
import { useToast } from '../Toast/Toast';
import './Controls.css';

/** Fit status and the main actions, as a row in the Topbar. (Page settings are in the edit pane.) */
export function Controls() {
	const { paper, dispatch, canUndo, layout, select, setTrimPending, startEdition } = useEditor();
	const toast = useToast();
	const fileInput = useRef<HTMLInputElement>(null);
	const [exporting, setExporting] = useState(false);

	const label = PAGES[paper.pageSize].label;
	const unfilled = findUnfilled(paper);
	let status = '';
	let warn = false;
	if (layout) {
		if (paper.overflow === 'shrink') {
			status = layout.shrinkScale < 0.995 ? `Shrunk to ${Math.round(layout.shrinkScale * 100)}% to fit one ${label} page.` : `✓ Fits on one ${label} page.`;
		} else if (layout.pages === 1) {
			status = `✓ Fits on one ${label} page.`;
		} else {
			status = `${layout.pages} ${label} pages. Choose “Shrink to fit” to keep it on one.`;
			warn = true;
		}
	}
	if (unfilled.length) {
		status += ` Not filled in: ${unfilled.map((t) => `[${t}]`).join(', ')}.`;
		warn = true;
	}

	const openFile = async (file: File | undefined) => {
		if (!file) return;
		try {
			startEdition(await readPaperFile(file));
			toast(`Opened “${file.name}” as a new edition. The previous one is under “Editions”.`);
		} catch {
			toast('Couldn’t read that file. Is it a newspaper export (.json)?');
		}
	};

	return (
		<section className="controls" aria-label="Paper actions">
			<p className={`fit-status${warn ? ' is-warn' : ''}`} role="status">
				{status}
			</p>

			<div className="button-grid">
				<button
					type="button"
					className="primary"
					onClick={() => {
						dispatch({ type: 'replace', paper: randomEdition(paper) });
						setTrimPending(true);
						select(null);
						toast('A whole new paper: name, style and stories.', { undo: true });
					}}
					title="A whole new paper for this edition: name, date, style, columns and stories. Print size and your names stay. (You can undo it.)"
				>
					🎲 Randomize
				</button>
				<button type="button" disabled={!canUndo} onClick={() => dispatch({ type: 'undo' })}>
					↶ Undo
				</button>
				<button
					type="button"
					onClick={() => {
						dispatch({ type: 'clear' });
						select(null);
						toast('Page cleared.', { undo: true });
					}}
				>
					Clear page
				</button>
				<button type="button" onClick={() => window.print()}>
					Print / PDF
				</button>
				<button
					type="button"
					disabled={exporting}
					title="Download the paper as images (JPEG, one per page), e.g. for a virtual tabletop or chat"
					onClick={async () => {
						setExporting(true);
						try {
							const pages = await exportPages(fileBaseName(paper));
							toast(pages === 1 ? 'Image downloaded.' : `${pages} images downloaded, one per page.`);
						} catch {
							toast('Sorry, the image couldn’t be made. Try Print / PDF instead.');
						} finally {
							setExporting(false);
						}
					}}
				>
					{exporting ? 'Rendering…' : 'Export image'}
				</button>
				<button type="button" onClick={() => downloadPaper(paper)}>
					Save file
				</button>
				<button type="button" onClick={() => fileInput.current?.click()}>
					Open file
				</button>
			</div>
			<input
				ref={fileInput}
				type="file"
				accept="application/json,.json"
				hidden
				onChange={(e) => {
					openFile(e.target.files?.[0]);
					e.target.value = '';
				}}
			/>
		</section>
	);
}
