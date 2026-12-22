import { useMemo, type ElementType } from 'react';
import { usePaperView } from '../../state/PaperView';
import { nameMap, splitTokens } from '../../state/names';
import './NamedText.css';

interface Props {
	text: string;
	as?: ElementType;
	className?: string;
	/** Which field this text comes from; clicking it focuses that field in the edit pane. */
	field?: string;
}

/** Renders text with [NAME] placeholders replaced. Unset names stay visible and highlighted on screen. */
export function NamedText({ text, as: Tag = 'span', className, field }: Props) {
	const paper = usePaperView();
	const names = useMemo(() => nameMap(paper.names), [paper.names]);
	return (
		<Tag className={className} data-field={field}>
			{splitTokens(text, names).map((part, i) =>
				'text' in part ? (
					part.text
				) : part.value ? (
					part.value
				) : (
					<span key={i} className="unfilled" title={`[${part.token}] is not set. Fill it in under “Names”.`}>
						[{part.token}]
					</span>
				),
			)}
		</Tag>
	);
}
