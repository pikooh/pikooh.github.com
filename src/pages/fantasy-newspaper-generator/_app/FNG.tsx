import type { ReactNode } from 'react';

import {DragDropProvider, useDroppable} from '@dnd-kit/react';
import {useSortable} from '@dnd-kit/react/sortable';
import classNames from 'classnames';
import {CollisionPriority} from '@dnd-kit/abstract';
import TextInput from "./Input/TextInput.tsx";
import {PREVIEW_ID, useLayout, usePaperConfig} from './state';
import {getRandomPageTitle} from "./content/content.ts";
import {COLUMN_COUNT_OPTIONS, type Item, PAPER_SIZE_OPTIONS} from "./content/types.ts";
import Page from "./Page/Page.tsx";
import { PlaceholdersProvider } from "./Placeholders/PlaceholdersContext.tsx";
import ItemContent from "./ItemContent/ItemContent.tsx";
import Library from "./Library/Library.tsx";

import './FNG.css';
import RadioInput from "./Input/RadioInput.tsx";
import Line from "./Line/Line.tsx";
import PlaceholderManager from "./Placeholders/PlaceholderManager.tsx";

type ColumnProps = {
	id: string;
	children: ReactNode;
};

type SortableItemProps = {
	item: Item;
	column: string;
	index: number;
};

const Column = ({children, id}: ColumnProps) => {
	const {ref} = useDroppable({
		id,
		type: 'column',
		accept: ['item', 'library'],
		collisionPriority: CollisionPriority.Low,
	});

	return (
		<div className="column" ref={ref}>
			{children}
		</div>
	);
}


const SortableItem = ({item, column, index}: SortableItemProps) => {
	const {ref, isDragging, isDropping} = useSortable({
		id: item.id,
		index,
		group: column,
		type: 'item',
		accept: ['item', 'library'],
	});

	return (
		<div ref={ref} className={classNames('sortable-item', { 'sortable-item--preview': item.id === PREVIEW_ID })}>
			<ItemContent item={item} isDragging={isDragging} isDropping={isDropping} />
		</div>
	);
}

export default function FantasyNewspaperGenerator() {
	const { layout, moveItem, previewFromLibrary, addFromLibrary } = useLayout();
	const { paperConfig, updatePaperConfig } = usePaperConfig();
	const { size, columns, title } = paperConfig;


	return (
		<PlaceholdersProvider layout={layout}>
			<DragDropProvider
				onDragOver={moveItem}
				onDragMove={previewFromLibrary}
				onDragEnd={addFromLibrary}
			>
				<div className="fng">
					<div className="header">
						<h1>Fantasy Newspaper Generator</h1>
					</div>

					<div className="library">
						<PlaceholderManager />
						<Library />
					</div>

					<div className="newspaper">
						<Page size={size}>
							<Line />
							<div className="newspaper__header">
								<p>Volume 32</p>
								<p>Fireday, 3rd of March</p>
								<p>3 coppers</p>
							</div>
							<Line />
								<h1 className="newspaper__title">{title}</h1>
								<p className="newspaper__subtitle">The news of today, tomorrow</p>
							<Line />

							<div className="newspaper__content">
								{Object.entries(layout).slice(0, columns).map(([column, items]) => (
									<Column key={column} id={column}>
										{items.map((item, index) => (
											<SortableItem key={item.id} item={item} index={index} column={column} />
										))}
									</Column>
								))}
							</div>
						</Page>

						<Page size={size}>
							page 2
						</Page>
					</div>


					<div className="context">
						<div className="context__row">
							<TextInput
								label="Paper's title"
								value={title}
								onChange={(newTitle) => updatePaperConfig((draft) => {draft.title = newTitle;})}
								onRandom={() => updatePaperConfig((draft) => {draft.title = getRandomPageTitle();})}
							/>

							<RadioInput
								label="Page size"
								name="pagesize"
								options={PAPER_SIZE_OPTIONS}
								value={size}
								onChange={(newSize) => updatePaperConfig((draft) => { draft.size = newSize; })}
							/>

							<RadioInput
								label="Columns"
								name="columns"
								options={COLUMN_COUNT_OPTIONS}
								value={columns}
								onChange={(newColumns) => updatePaperConfig((draft) => { draft.columns = newColumns; })}
							/>
						</div>
					</div>
				</div>
			</DragDropProvider>
		</PlaceholdersProvider>
	);
}
