import { Library } from '../Library/Library';
import { NamesPanel } from '../NamesPanel/NamesPanel';
import './Sidebar.css';

/**
 * Left column: names and the library of pre-made blocks. (Title and page settings are in the Topbar.)
 * On smaller screens it's a drawer that slides in from the left; `open` only matters there.
 */
export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
	return (
		<aside
			id="sidebar"
			className={open ? 'sidebar ui is-open' : 'sidebar ui'}
			onKeyDown={(e) => {
				if (e.key === 'Escape' && open) {
					e.stopPropagation();
					onClose();
				}
			}}
		>
			<button type="button" className="sidebar-close" onClick={onClose}>
				Close ✕
			</button>
			<NamesPanel />
			<Library />
		</aside>
	);
}
