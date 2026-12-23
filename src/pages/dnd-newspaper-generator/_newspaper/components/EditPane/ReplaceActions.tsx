import { useState } from 'react';
import { Picker, type PickerItem } from '../Picker/Picker';
import { useToast } from '../Toast/Toast';

/**
 * "🎲 Random" and "Browse…" for the lead story or a block: swaps in pre-made content.
 * `onReplace(key)` gets a Picker item key, or null for a random one. Says so with an Undo toast.
 * Just the two buttons: put them in a `.pane-actions` row (together with other buttons, if any).
 */
export function ReplaceActions({
	what,
	pickerTitle,
	pickerHint,
	items,
	onReplace,
}: {
	/** Shown in the toast: "<what> replaced." */
	what: string;
	pickerTitle: string;
	pickerHint: string;
	/** Built only when the picker opens. */
	items: () => PickerItem[];
	onReplace: (key: string | null) => void;
}) {
	const toast = useToast();
	const [browsing, setBrowsing] = useState(false);
	const replace = (key: string | null) => {
		setBrowsing(false);
		onReplace(key);
		toast(`${what} replaced.`, { undo: true });
	};

	return (
		<>
			<button type="button" onClick={() => replace(null)} title="Replace with another random one">
				<span className="emoji" aria-hidden="true">🎲</span> Random
			</button>
			<button type="button" onClick={() => setBrowsing(true)} title={pickerTitle}>
				Browse…
			</button>
			{browsing && <Picker title={pickerTitle} hint={pickerHint} items={items()} onClose={() => setBrowsing(false)} onPick={replace} />}
		</>
	);
}
