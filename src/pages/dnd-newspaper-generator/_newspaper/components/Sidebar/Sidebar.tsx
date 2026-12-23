import { memo } from 'react';
import { Library } from '../Library/Library';
import { NamesPanel } from '../NamesPanel/NamesPanel';
import { QualityControl } from '../QualityControl/QualityControl';
import './Sidebar.css';

/**
 * Left column: checks before printing, names, and the library of pre-made blocks.
 * On smaller screens it's a drawer that slides in from the left; `open` only matters there.
 */
export const Sidebar = memo(function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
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
			<QualityControl />
			<NamesPanel />
			<Library onAdded={onClose} />
		</aside>
	);
});
