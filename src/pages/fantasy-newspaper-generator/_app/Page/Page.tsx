import type { CSSProperties, ReactNode } from 'react';
import { PAGE_RATIOS, type PaperSize } from '../content/types.ts';

import './Page.css';

type PageProps = {
	size: PaperSize;
	children: ReactNode;
};

const Page = ({ size, children }: PageProps) => (
	<div className="page" style={{ '--page-ratio': PAGE_RATIOS[size] } as CSSProperties}>
		<div className="page__content">{children}</div>
	</div>
);

export default Page;
