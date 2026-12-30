import type { ItemData } from '../content/types.ts';
import classNames from "classnames";
import { useEffect } from 'react';
import { usePlaceholders } from '../Placeholders/PlaceholdersContext.tsx';
import { findPlaceholders } from '../Placeholders/placeholders.ts';

import './ItemContent.css';

type ItemContentProps = {
	item: ItemData;
	mode?: 'library' | 'page';
}

// Renders an item according to its type. Used in the library and on the page.
const ItemContent = ({ item, mode = 'page' }: ItemContentProps) => {
	// undefined placeholders used on the page (not in the library) will get the bashies
	const { addMissingPlaceholders, fill } = usePlaceholders();
	const allText = Object.values(item.content).join('\n');
	useEffect(() => {
		if (mode === 'page') {
			addMissingPlaceholders(findPlaceholders(allText));
		}
	}, [mode, allText, addMissingPlaceholders]);

	switch (item.type) {
		case 'article':
			return (
				<div className={classNames('item', 'item--article', {
					'item--library': mode === 'library',
				})}>
					<div className="item__kicker">{fill(item.content.kicker)}</div>
					<h2 className="item__title">{fill(item.content.title)}</h2>
					<p className="item__text">{fill(item.content.text)}</p>
				</div>
			);
		case 'ad':
			return (
				<div className={classNames('item', 'item--ad', {
					'item--library': mode === 'library',
				})}>
					<h2 className="item__title">{fill(item.content.title)}</h2>
					<p className="item__text">{fill(item.content.text)}</p>
					<div className="item__footer">{fill(item.content.footer)}</div>
				</div>
			);
	}
};

export default ItemContent;
