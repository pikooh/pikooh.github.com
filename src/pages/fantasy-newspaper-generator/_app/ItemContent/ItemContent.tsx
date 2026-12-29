import type { ItemData } from '../content/types.ts';
import classNames from "classnames";

import './ItemContent.css';

type ItemContentProps = {
	item: ItemData;
	mode?: 'library' | 'page';
}

// Renders an item according to its type. Used in the library and on the page.
const ItemContent = ({ item, mode = 'page' }: ItemContentProps) => {
	switch (item.type) {
		case 'article':
			return (
				<div className={classNames('item', 'item--article', {
					'item--library': mode === 'library',
				})}>
					<div className="item__kicker">{item.content.kicker}</div>
					<h2 className="item__title">{item.content.title}</h2>
					<p className="item__text">{item.content.text}</p>
				</div>
			);
		case 'ad':
			return (
				<div className={classNames('item', 'item--ad', {
					'item--library': mode === 'library',
				})}>
					<h2 className="item__title">{item.content.title}</h2>
					<p className="item__text">{item.content.text}</p>
					<div className="item__footer">{item.content.footer}</div>
				</div>
			);
	}
};

export default ItemContent;
