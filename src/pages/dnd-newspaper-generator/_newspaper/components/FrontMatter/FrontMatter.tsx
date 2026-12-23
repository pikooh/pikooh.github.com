import type { ElementType, MouseEvent } from 'react';
import { LEAD, useEditor } from '../../state/EditorContext';
import { usePaperView } from '../../state/PaperView';
import { NamedText } from '../NamedText/NamedText';
import './FrontMatter.css';

/** One front-page text. Empty texts show a hint on screen (if given) so there's still something to click. */
function Text({ path, as = 'p', className, hint, dropCap }: { path: string; as?: ElementType; className: string; hint?: string; dropCap?: boolean }) {
	const paper = usePaperView();
	const [group, key] = path.split('.') as ['masthead' | 'lead', string];
	const value = (paper[group] as Record<string, string>)[key] ?? '';
	if (value.trim()) return <NamedText as={as} className={className} field={path} text={value} dropCap={dropCap} />;
	if (!hint) return null;
	const Tag = as;
	return (
		<Tag className={`${className} empty-hint editor-only`} data-field={path}>
			{hint}
		</Tag>
	);
}

/**
 * Clicking front-page text opens it in the edit pane with that field focused: the lead story in its
 * own pane (anywhere in it counts), the masthead in the paper settings.
 */
function useOpenField() {
	const { select } = useEditor();
	return (e: MouseEvent) => {
		const target = e.target as HTMLElement;
		const path = target.closest<HTMLElement>('[data-field]')?.dataset.field;
		if (path?.startsWith('lead.') || (!path && target.closest('.lead'))) {
			e.stopPropagation();
			select(LEAD, path ?? 'lead.headline');
		} else if (path) {
			e.stopPropagation();
			select(null, path);
		}
	};
}

/** Masthead and lead story at the top of page 1. */
export function FrontMatter() {
	const open = useOpenField();
	const { selectedId } = useEditor();
	return (
		<div onClick={open}>
			<header className="masthead">
				<div className="masthead-meta">
					<span>
						<Text path="masthead.issue" as="span" className="meta" hint="Issue" />
					</span>
					<span>
						<Text path="masthead.date" as="span" className="meta" hint="Date" />
					</span>
					<span>
						<Text path="masthead.price" as="span" className="meta" hint="Price" />
					</span>
				</div>
				<Text path="masthead.name" as="h1" className="masthead-name" hint="Name of the paper" />
				<Text path="masthead.tagline" className="masthead-tagline" hint="Motto" />
			</header>
			<section className={selectedId === LEAD ? 'lead is-selected' : 'lead'}>
				<Text path="lead.kicker" className="lead-kicker" />
				<Text path="lead.headline" as="h2" className="lead-headline" hint="Lead headline: click to edit" />
				<Text path="lead.subhead" className="lead-subhead" />
				<Text path="lead.byline" className="lead-byline" />
				<Text path="lead.body" as="div" className="lead-body" dropCap />
			</section>
		</div>
	);
}

/** Small header on page 2 and later. */
export function RunningHead({ page }: { page: number }) {
	const open = useOpenField();
	return (
		<header className="running-head" onClick={open}>
			<span>
				<Text path="masthead.name" as="span" className="running-name" />
			</span>
			<span>Page {page}</span>
			<span>
				<Text path="masthead.date" as="span" className="meta" />
			</span>
		</header>
	);
}
