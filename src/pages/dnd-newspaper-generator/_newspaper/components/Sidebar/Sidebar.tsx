import { Library } from '../Library/Library';
import { NamesPanel } from '../NamesPanel/NamesPanel';
import './Sidebar.css';

/** Left column: names and the library of pre-made blocks. (Title and page settings are in the Topbar.) */
export function Sidebar() {
	return (
		<aside className="sidebar ui">
			<NamesPanel />
			<Library />
		</aside>
	);
}
