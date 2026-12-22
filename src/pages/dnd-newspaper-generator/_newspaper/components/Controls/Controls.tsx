import { useRef } from 'react';
import { useEditor } from '../../state/EditorContext';
import { PAGES, randomPaper, type Overflow, type PageSize } from '../../state/model';
import { findUnfilled } from '../../state/names';
import { downloadPaper, readPaperFile } from '../../state/storage';
import { useToast } from '../Toast/Toast';
import './Controls.css';

function Segmented<T extends string | number>({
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
		<div className="controls-row">
			<span className="controls-label">{label}</span>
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

/** Page settings, fit status and the main actions, laid out as a horizontal bar (see Topbar). */
export function Controls() {
	const { paper, dispatch, canUndo, layout, select, setTrimPending } = useEditor();
	const toast = useToast();
	const fileInput = useRef<HTMLInputElement>(null);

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
			dispatch({ type: 'replace', paper: await readPaperFile(file) });
			select(null);
			toast(`Loaded “${file.name}”.`, { undo: true });
		} catch {
			toast('Couldn’t read that file. Is it a newspaper export (.json)?');
		}
	};

	return (
		<section className="controls" aria-label="Page settings">
			<div className="controls-settings">
				<Segmented<2 | 3>
					label="Columns"
					value={paper.columnCount}
					options={[[2, '2'], [3, '3']]}
					onChange={(columnCount) => dispatch({ type: 'setSetting', columnCount })}
				/>
				<Segmented<PageSize>
					label="Print size"
					value={paper.pageSize}
					options={[['a4', 'A4'], ['letter', 'Letter']]}
					onChange={(pageSize) => dispatch({ type: 'setSetting', pageSize })}
				/>
				<Segmented<Overflow>
					label="Too long?"
					value={paper.overflow}
					options={[['pages', 'New page'], ['shrink', 'Shrink to fit']]}
					onChange={(overflow) => dispatch({ type: 'setSetting', overflow })}
				/>
			</div>
			<p className={`fit-status${warn ? ' is-warn' : ''}`} role="status">
				{status}
			</p>

			<div className="button-grid">
				<button
					type="button"
					className="primary"
					onClick={() => {
						dispatch({ type: 'replace', paper: randomPaper(paper) });
						setTrimPending(true);
						select(null);
						toast('Fresh edition printed!', { undo: true });
					}}
				>
					🎲 Random edition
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
