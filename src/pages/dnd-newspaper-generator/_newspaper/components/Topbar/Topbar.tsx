import { memo, useLayoutEffect, useRef } from 'react';
import { Controls } from '../Controls/Controls';
import { Editions } from '../Editions/Editions';
import './Topbar.css';

/** Header bar across the top: title, editions, fit status and the main actions. */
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
			<button type="button" className="topbar-library" aria-expanded={libraryOpen} aria-controls="sidebar" onClick={onToggleLibrary}>
				☰ Library
			</button>
			<h1 className="topbar-title">Fantasy Newspaper Generator</h1>
			<Editions />
			<Controls />
		</header>
	);
});
