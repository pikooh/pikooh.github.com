import { memo, useLayoutEffect, useRef } from 'react';
import { Controls } from '../Controls/Controls';
import { Editions } from '../Editions/Editions';
import { HowTo } from '../HowTo/HowTo';
import { useNeedsAttention } from '../QualityControl/QualityControl';
import './Topbar.css';

/** Header bar across the top: title, editions, "How it works" and the main actions. */
export const Topbar = memo(function Topbar({ libraryOpen, onToggleLibrary }: { libraryOpen: boolean; onToggleLibrary: () => void }) {
	const ref = useRef<HTMLElement>(null);

	// The side columns stick below the bar, so they need to know how tall it is (it wraps on narrow screens).
	useLayoutEffect(() => {
		const el = ref.current!;
		const root = document.documentElement;
		const update = () => root.style.setProperty('--topbar-h', `${el.offsetHeight}px`);
		update();
		const observer = new ResizeObserver(update);
		observer.observe(el);
		return () => {
			observer.disconnect();
			root.style.removeProperty('--topbar-h');
		};
	}, []);

	return (
		<header ref={ref} className="topbar ui">
			<LibraryToggle open={libraryOpen} onToggle={onToggleLibrary} />
			<h1 className="topbar-title">Fantasy Newspaper Generator</h1>
			<Editions />
			<HowTo />
			<Controls />
		</header>
	);
});

/**
 * Opens the left column on smaller screens (where it's a drawer). A dot shows when Quality Control
 * (in that drawer) has something to say. Its own component, so only this button redraws while you type.
 */
function LibraryToggle({ open, onToggle }: { open: boolean; onToggle: () => void }) {
	const needsAttention = useNeedsAttention();
	return (
		<button type="button" className="topbar-library" aria-expanded={open} aria-controls="sidebar" onClick={onToggle}>
			☰ Library
			{needsAttention && (
				<span className="attention-dot" title="Quality Control has something to check">
					<span className="visually-hidden"> (Quality Control has something to check)</span>
				</span>
			)}
		</button>
	);
}
