// Turns pre-made content (templates.ts) into Picker cards.

import { BLOCKS, LEADS, sameTypeAndTitle, materialize, type Block, type LeadContent, type Template } from '../../state/model';
import { BlockView } from '../Block/Block';
import { NamedText } from '../NamedText/NamedText';
import type { PickerItem } from './Picker';

/** All the words in a template or lead story, for the search box. */
const textOf = (content: Template | LeadContent) =>
	Object.values(content)
		.flatMap((v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap((i) => [i.label, i.text]) : []))
		.join(' ');

/** Pre-made blocks of the same type as `block`, with the one it shows marked. Keys are indexes into BLOCKS. */
export function blockItems(theme: string, block: Block): PickerItem[] {
	return BLOCKS.flatMap((tpl, i) =>
		tpl.type !== block.type
			? []
			: [
					{
						key: String(i),
						text: textOf(tpl),
						badge: sameTypeAndTitle(block, tpl) ? 'In use' : undefined,
						content: (
							<div className="paper picker-preview" data-theme={theme}>
								<BlockView block={materialize(tpl)} />
							</div>
						),
					},
				],
	);
}

/** Lead stories. Keys are indexes into LEADS. */
export function leadItems(theme: string, current: LeadContent): PickerItem[] {
	return LEADS.map((lead, i) => ({
		key: String(i),
		text: textOf(lead),
		badge: lead.headline === current.headline ? 'In use' : undefined,
		content: (
			<div className="paper picker-lead" data-theme={theme}>
				{lead.kicker && <NamedText as="p" className="picker-lead-kicker" text={lead.kicker} />}
				<NamedText as="h3" text={lead.headline} />
				{lead.subhead && <NamedText as="p" className="picker-lead-sub" text={lead.subhead} />}
				<NamedText as="p" className="picker-lead-body" text={lead.body.split('\n')[0]} />
			</div>
		),
	}));
}
