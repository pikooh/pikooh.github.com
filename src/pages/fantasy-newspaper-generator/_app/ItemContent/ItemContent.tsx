import type { ItemData } from '../content/types.ts';
import classNames from "classnames";
import { usePlaceholders } from '../Placeholders/PlaceholdersContext.tsx';

import './ItemContent.css';

type ItemContentProps = {
	item: ItemData;
	mode?: 'library' | 'page';
	isDragging?: boolean;
	isDropping?: boolean;
}

// Renders an item according to its type. Used in the library and on the page.
const ItemContent = ({ item, mode = 'page', isDragging = false, isDropping = false }: ItemContentProps) => {
	const { fill } = usePlaceholders();

	// only replace variables in page, not in library
	// TODO: maybe replace all item.content's properties in one go if mode === page so we don't have to write replacePlaceholders a 100 times
	const replacePlaceholders = mode === 'page' ? fill : (x : string) => x;

	switch (item.type) {
		case 'article':
			return (
				<div className={classNames('item', 'item--article', {
					'item--library': mode === 'library',
					'item--dragging': isDragging,
					'item--dropping': isDropping,
				})}>
					<div className="item__kicker">{replacePlaceholders(item.content.kicker)}</div>
					<h2 className="item__title">{replacePlaceholders(item.content.title)}</h2>
					<p className="item__text">{replacePlaceholders(item.content.text)}</p>
				</div>
			);
		case 'ad':
			return (
				<div className={classNames('item', 'item--ad', {
					'item--library': mode === 'library',
					'item--dragging': isDragging,
					'item--dropping': isDropping,
				})}>
					<h2 className="item__title">{replacePlaceholders(item.content.title)}</h2>
					<p className="item__text">{replacePlaceholders(item.content.text)}</p>
					<div className="item__footer">{replacePlaceholders(item.content.footer)}</div>
				</div>
			);
	}
};

export default ItemContent;
