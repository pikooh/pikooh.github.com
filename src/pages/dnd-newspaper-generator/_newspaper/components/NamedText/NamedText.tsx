import { useMemo, type ElementType, type ReactNode } from 'react';
import { usePaperView } from '../../state/PaperView';
import { nameMap, splitTokens } from '../../state/names';
import './NamedText.css';

interface Props {
	text: string;
	as?: ElementType;
	className?: string;
	/** Which field this text comes from; clicking it focuses that field in the edit pane. */
	field?: string;
	/**
	 * Set the first letter as a big drop cap (<span class="drop-cap">). A real element rather than CSS
	 * ::first-letter, so it also shows up in exported images (see App/exportImage.ts).
	 */
	dropCap?: boolean;
}

/** Renders text with [NAME] placeholders replaced. Unset names stay visible and highlighted on screen. */
export function NamedText({ text, as: Tag = 'span', className, field, dropCap }: Props) {
	const paper = usePaperView();
	const names = useMemo(() => nameMap(paper.names), [paper.names]);
	const nodes: ReactNode[] = splitTokens(text, names).map((part, i) =>
		'text' in part ? (
			part.text
		) : part.value ? (
			part.value
		) : (
			<span key={i} className="unfilled" title={`[${part.token}] is not set. Fill it in under “Names”.`}>
				[{part.token}]
			</span>
		),
	);
	if (dropCap && typeof nodes[0] === 'string') {
		// The first letter, with any opening quote or bracket in front of it (like ::first-letter does).
		const cap = nodes[0].match(/^[“"'‘(]*\S/)?.[0];
		if (cap) nodes.splice(0, 1, <span key="drop-cap" className="drop-cap">{cap}</span>, nodes[0].slice(cap.length));
	}
	return (
		<Tag className={className} data-field={field}>
			{nodes}
		</Tag>
	);
}
