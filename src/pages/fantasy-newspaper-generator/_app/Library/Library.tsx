import { ADVERTS, ARTICLES } from '../content/content.ts';
import { CONTENT_LABELS } from '../content/types.ts';
import LibraryCard from '../LibraryCard/LibraryCard.tsx';

import './Library.css';

const Library = () => (
	<div className="library">
		<h2>{CONTENT_LABELS.article}s</h2>
		<div className="library__card-container">
			{ARTICLES.map((content, index) => (
				<LibraryCard key={`article-${index}`} id={`library-article-${index}`} item={{ type: 'article', content }} />
			))}
		</div>

		<h2>{CONTENT_LABELS.ad}s</h2>
		<div className="library__card-container">
			{ADVERTS.map((content, index) => (
				<LibraryCard key={`ad-${index}`} id={`library-ad-${index}`} item={{ type: 'ad', content }} />
			))}
		</div>
	</div>
);

export default Library;
