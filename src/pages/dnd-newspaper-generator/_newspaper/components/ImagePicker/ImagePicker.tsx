import { useRef, useState, type DragEvent } from 'react';
import { imageFiles, readImageFile } from '../../App/imageInput';
import { useEditor } from '../../state/EditorContext';
import { TONES, TONE_LABELS, type Block } from '../../state/model';
import { useToast } from '../Toast/Toast';
import './ImagePicker.css';

export const pasteShortcut =
	typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘V' : 'Ctrl+V';

/** Edit pane section of an image block: upload / drop / paste a picture, and pick how it's printed. */
export function ImagePicker({ block }: { block: Block }) {
	const { dispatch } = useEditor();
	const toast = useToast();
	const fileInput = useRef<HTMLInputElement>(null);
	const [over, setOver] = useState(false);
	const tone = block.tone ?? 'greyscale';

	const use = async (file: File | undefined) => {
		if (!file) return;
		try {
			dispatch({ type: 'setImage', id: block.id, image: await readImageFile(file) });
		} catch {
			toast('That file couldn’t be read as an image.');
		}
	};

	const onDrop = (e: DragEvent) => {
		e.preventDefault();
		e.stopPropagation(); // handled here, not by the page-wide drop handler
		setOver(false);
		const file = imageFiles(e.dataTransfer)[0];
		if (file) use(file);
		else toast('Only images can be dropped here.');
	};

	return (
		<>
			<div className="pane-field">
				<span className="pane-label">Picture</span>
				<div
					className={`image-picker${over ? ' is-over' : ''}`}
					onDragOver={(e) => {
						e.preventDefault();
						e.stopPropagation();
						setOver(true);
					}}
					onDragLeave={() => setOver(false)}
					onDrop={onDrop}
				>
					{block.image ? (
						<img className={`tone--${tone}`} src={block.image.src} alt="" />
					) : (
						<p>
							Drop an image here, or paste one with <kbd>{pasteShortcut}</kbd>.
							<br />
							It’s kept in this browser and in saved files, never uploaded.
						</p>
					)}
					<div className="image-picker-actions">
						<button type="button" className={block.image ? undefined : 'primary'} onClick={() => fileInput.current?.click()}>
							{block.image ? 'Replace…' : '⤒ Upload image…'}
						</button>
						{block.image && (
							<button type="button" className="danger" onClick={() => dispatch({ type: 'setImage', id: block.id, image: null })}>
								Remove picture
							</button>
						)}
					</div>
					<input
						ref={fileInput}
						type="file"
						accept="image/*"
						hidden
						onChange={(e) => {
							use(e.target.files?.[0]);
							e.target.value = ''; // so the same file can be chosen again
						}}
					/>
				</div>
			</div>

			<div className="pane-field">
				<span className="pane-label">Print as</span>
				<div className="segmented" role="group" aria-label="Print as">
					{TONES.map((t) => (
						<button key={t} type="button" aria-pressed={tone === t} onClick={() => dispatch({ type: 'setImage', id: block.id, tone: t })}>
							{TONE_LABELS[t]}
						</button>
					))}
				</div>
			</div>
		</>
	);
}
