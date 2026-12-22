/** A small 🎲 button that sits inside a field (see Field's `action`). */
export function Dice({ title, onClick }: { title: string; onClick: () => void }) {
	return (
		<button type="button" className="icon field-action" title={title} aria-label={title} onClick={onClick}>
			🎲
		</button>
	);
}
