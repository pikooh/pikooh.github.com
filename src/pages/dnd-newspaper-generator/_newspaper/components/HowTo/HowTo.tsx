import { useRef } from 'react';
import { mailLink } from '../../state/feedback';
import { modKey, pasteShortcut } from '../../App/keys';
import './HowTo.css';

const FEEDBACK_LINK = mailLink('Fantasy Newspaper Generator');

/** "Help?!" in the Topbar: what this is for, a short guide in a modal, and a way to send feedback. */
export function HowTo() {
	const dialog = useRef<HTMLDialogElement>(null);
	const close = () => dialog.current?.close();

	return (
		<>
			<button type="button" className="howto-toggle" onClick={() => dialog.current?.showModal()}>
				Help?!
			</button>

			{/* A native <dialog>: focus stays inside, and Esc closes it. */}
			<dialog
				ref={dialog}
				className="howto ui"
				aria-labelledby="howto-title"
				onKeyDown={(e) => {
					if (e.key === 'Escape') e.stopPropagation(); // don't also trigger the editor's Esc (deselect)
				}}
				onClick={(e) => {
					if (e.target === e.currentTarget) close(); // click on the backdrop
				}}
			>
				<header className="howto-header">
					<h2 id="howto-title">How does this work?!</h2>
					<button type="button" className="icon" aria-label="Close" onClick={close}>
						✕
					</button>
				</header>

				<div className="howto-body">
					<p className="howto-intro">
						Has this ever happened to you? You need your players to find something out, but having them "accidentally" overhear it in
						the tavern <i>again</i> feels a bit lazy. Fret not! Hand them a physical newspaper instead, with news from
						the very town they're in, adverts, horoscopes and - oh my! - a plot hook. How convenient!
					</p>
					<p className="howto-intro">
						Make one here for your tabletop campaign: fill it with news, rumours, adverts and wanted posters, then
						print it as a handout or share it as an image on your virtual tabletop.
					</p>
					<p className="howto-intro">
						Start from a random paper and change what you like, or build one from scratch. It's free, it runs in your
						browser, needs no account and no data leaves your device.
					</p>

					<section>
						<h3>Making a paper</h3>
						<ul>
							<li>
								Click anything on the paper to edit it on the right. Drag a block to move it.
							</li>
							<li>
								Add stories, ads, etc. from the <strong>Library</strong> on the left: drag one onto the page, or click it. Start blank (e.g. by using <kbd>Clear Page</kbd>) or from a ready-made one.
							</li>
							<li>
								Personalise your newspaper: write <code>[TOWN]</code>, <code>[VILLAIN]</code> or any variable of your own in a text. Change it once under "<strong>Names</strong>", and it'll be replaced everywhere (except in this help text, that would be confusing). Look at you, programming!
							</li>
							<li>
								<kbd>🎲 Randomize</kbd> makes a whole new paper. In text fields, the small dice pick content from a pre-written list
							</li>
							<li>
								Choose between 3 different styles: <strong>CLassic</strong> old-timey newspaper, an elegant <strong>elven</strong> edition or the <strong>rough</strong> rag that could be found in pirate towns or larger ork camps, perhaps.
							</li>
							<li>
								Add an <strong>Image</strong> block, then drop a picture on it or paste one with <kbd>{pasteShortcut}</kbd>. It never leaves your device and isn't uploaded anywhere.
							</li>
							<li>
								<strong>Quality Control</strong> (appears on the top left, if something's off) tells you when the paper runs slightly over, something is in it twice, or a name isn't filled in.
							</li>
							<li>
								Add <strong>empty spaces</strong> between stories so you can glue your own physical things into them or write something by hand. Maybe invisible ink, only revealed by the warmth of a candle? A wax seal? Who knows, you're the DM!
							</li>
						</ul>
					</section>

					<section>
						<h3>Printing and sharing</h3>
						<ul>
							<li>
								<kbd>Print / PDF</kbd> for paper handouts. Turn on "<strong>Background graphics</strong>" in the print window to keep the paper's texture.
							</li>
							<li>
								<kbd>Export Image</kbd> generates JPEG images to be used in virtual tabletops or a chat (one picture per page).
							</li>
						</ul>
					</section>

					<section>
						<h3>Keeping your papers</h3>
						<ul>
							<li>
								Your newspapers are kept <strong>in this browser only</strong>. Clearing your browser data, using a private tab or using another
								computer means they're gone. <kbd>Save file</kbd> makes a backup; <kbd>Open file</kbd> brings it back.
							</li>
							<li>
								<kbd>Edition</kbd> (next to the title) lists your papers. "Next issue" continues a running paper with an increased number and date.
							</li>
						</ul>
					</section>

					<section>
						<h3>Shortcuts</h3>
						<dl className="howto-keys">
							<dt>
								<kbd>Del</kbd>
							</dt>
							<dd>Remove the selected block</dd>
							<dt>
								<kbd>Esc</kbd>
							</dt>
							<dd>Back to the paper settings</dd>
							<dt>
								<kbd>{modKey}Z</kbd>
							</dt>
							<dd>Undo (outside text fields)</dd>
						</dl>
					</section>
				</div>

				<footer className="howto-footer">
					<p>Ideas, bugs, a story you'd like to see in the Library? Gimme!</p>
					<a className="howto-feedback" href={FEEDBACK_LINK}>
						Send feedback
					</a>
				</footer>
			</dialog>
		</>
	);
}
