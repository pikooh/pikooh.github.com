// Placeholder name (without brackets) -> its value, e.g. { TOWN: 'Waterdeep' } for [TOWN].
// An empty value means the placeholder is used somewhere but hasn't been filled in yet.
export type Placeholders = Record<string, string>;

// [TOWN], [TAVERN_NAME], [NPC2]: capital letters, digits and underscores in square brackets.
const PLACEHOLDER = /\[([A-Z][A-Z0-9_]*)\]/g;

/** gets names of the placeholders used in given text, e.g. `SOMEONE left the gate to [TOWN] open again. Was it [VILLAIN]?` ---> ["TOWN", "VILLAIN"] */
export const findPlaceholders = (text: string): string[] =>
	[...new Set(Array.from(text.matchAll(PLACEHOLDER), (match) => match[1]))];

/** `text` with each placeholder replaced by its value. Placeholders without a value are left as they are. */
export const fillPlaceholders = (text: string, placeholders: Placeholders): string =>
	text.replace(PLACEHOLDER, (match, name: string) => placeholders[name] || match);
