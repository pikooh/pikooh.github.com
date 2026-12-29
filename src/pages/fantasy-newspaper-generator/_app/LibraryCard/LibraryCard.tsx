import { useDraggable } from '@dnd-kit/react';
import { Feedback } from '@dnd-kit/dom';
import type { ItemData } from '../content/types.ts';
import ItemContent from '../ItemContent/ItemContent.tsx';

type LibraryCardProps = {
	/** Unique among all library cards. */
	id: string;
	item: ItemData;
};

const LibraryCard = ({ id, item }: LibraryCardProps) => {
	const { ref } = useDraggable({
		id,
		type: 'library',
		data: { item },
		plugins: [Feedback.configure({ feedback: 'clone' })],
	});

	return (
		<div ref={ref} className="library__card">
			<ItemContent item={item} mode="library" />
		</div>
	);
};

export default LibraryCard;
