import { ADVERTS, ARTICLES } from '../content/content.ts';
import { CONTENT_LABELS } from '../content/types.ts';
import LibraryCard from '../LibraryCard/LibraryCard.tsx';

const Library = () => (
	<>
		<h2>{CONTENT_LABELS.article}s</h2>
		{ARTICLES.map((content, index) => (
			<LibraryCard key={`article-${index}`} id={`library-article-${index}`} item={{ type: 'article', content }} />
		))}

		<h2>{CONTENT_LABELS.ad}s</h2>
		{ADVERTS.map((content, index) => (
			<LibraryCard key={`ad-${index}`} id={`library-ad-${index}`} item={{ type: 'ad', content }} />
		))}
	</>
);

export default Library;
