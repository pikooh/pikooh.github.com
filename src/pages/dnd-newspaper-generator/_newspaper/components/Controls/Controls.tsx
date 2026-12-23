import { useRef, useState } from 'react';
import { exportPages } from '../../App/exportImage';
import { useEditor, usePaper } from '../../state/EditorContext';
import { downloadPaper, fileBaseName, readPaperFile } from '../../state/storage';
import { randomEdition } from '../../state/suggestions';
import { useToast } from '../Toast/Toast';
import './Controls.css';

/** The main actions, as a row in the Topbar. (Page settings are in the edit pane; fit and name checks in QualityControl.) */
export function Controls() {
	const paper = usePaper();
	const { dispatch, canUndo, showRandom, startEdition } = useEditor();
	const toast = useToast();
	const fileInput = useRef<HTMLInputElement>(null);
	const [exporting, setExporting] = useState(false);

	const openFile = async (file: File | undefined) => {
		if (!file) return;
		try {
			if (startEdition(await readPaperFile(file))) toast(`Opened "${file.name}" as a new edition.`);
		} catch {
			toast("Couldn't read that file. Is it a newspaper export (.json)?");
		}
	};

	return (
		<section className="controls" aria-label="Paper actions">
			<div className="controls-buttons">
				<button
					type="button"
					className="primary"
					onClick={() => {
						showRandom(randomEdition(paper), 'this edition');
						toast('New paper.', { undo: true });
					}}
				>
					<span className="emoji" aria-hidden="true">🎲</span> Randomize
				</button>
				<button type="button" disabled={!canUndo} onClick={() => dispatch({ type: 'undo' })}>
					Undo
				</button>
				<button
					type="button"
					onClick={() => {
						dispatch({ type: 'clear' }); // the selected block is gone too: the pane goes back to the paper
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
					onClick={async () => {
						setExporting(true);
						try {
							await exportPages(fileBaseName(paper));
						} catch {
							toast("Sorry, the image couldn't be made. Try Print / PDF instead.");
						} finally {
							setExporting(false);
						}
					}}
				>
					{exporting ? 'Rendering...' : 'Export image'}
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
