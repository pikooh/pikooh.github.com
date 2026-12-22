import { Controls } from '../Controls/Controls';
import { Library } from '../Library/Library';
import { NamesPanel } from '../NamesPanel/NamesPanel';
import './Sidebar.css';

/** Left column: page settings, names and the library of pre-made blocks. */
export function Sidebar() {
	return (
		<aside className="sidebar ui">
			<header className="sidebar-header">
				<p className="sidebar-kicker">The Scribe’s Desk</p>
				<h1>Fantasy Newspaper Generator</h1>
				<p className="sidebar-flourish" aria-hidden="true">
					✦
				</p>
				<p className="muted">Click anything on the paper to edit it on the right. Drag blocks to move them.</p>
			</header>
			<Controls />
			<NamesPanel />
			<Library />
		</aside>
	);
}
