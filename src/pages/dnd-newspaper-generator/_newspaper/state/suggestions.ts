// Random suggestions for the masthead (the 🎲 buttons in the edit pane).

import { MASTHEAD_DEFAULT } from './templates';

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const between = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

/** Calls `make` until it comes up with something other than `current`. */
export function another(make: () => string, current: string): string {
	for (let i = 0; i < 20; i++) {
		const next = make();
		if (next !== current) return next;
	}
	return make();
}

/** Names for the paper, each with a motto to match: one per mood. */
export const MASTHEAD_SUGGESTIONS: { name: string; tagline: string }[] = [
	{ name: MASTHEAD_DEFAULT.name, tagline: MASTHEAD_DEFAULT.tagline },
	// Respectable
	{ name: 'The Crown & Quill', tagline: 'By Royal Appointment Since the Third Age' },
	{ name: 'The Realm Courier', tagline: 'Faithfully Delivered, Weather and Wyverns Permitting' },
	{ name: 'The Evening Chronicle', tagline: 'The Record of Our Times, Set Down in Honest Ink' },
	{ name: 'The Royal Gazette', tagline: 'Official Proclamations & Notices of the Court' },
	// Gossipy & comic
	{ name: 'The Tavern Tattler', tagline: 'Heard It Here First, Swear It Wasn’t Us' },
	{ name: 'The Gilded Goblet Gazette', tagline: 'News, Rumours & Other Things Overheard' },
	{ name: 'The Bugbear Bulletin', tagline: 'Read It Before It Reads You' },
	{ name: 'Ye Olde Rumour Mill', tagline: 'Mostly True Since Last Tuesday' },
	{ name: 'The Weekly Mimic', tagline: 'Not a Chest. Probably.' },
	// Grim & gothic
	{ name: 'The Raven’s Herald', tagline: 'Tidings From the Edge of the Dark' },
	{ name: 'The Gallows Gazette', tagline: 'All the News That’s Fit to Hang' },
	{ name: 'The Lantern', tagline: 'A Little Light Against the Long Night' },
	{ name: 'The Crypt Crier', tagline: 'Speaking for Those Who No Longer Can' },
	// Arcane
	{ name: 'The Arcane Observer', tagline: 'Divined Daily, Verified Occasionally' },
	{ name: 'The Scrying Glass', tagline: 'We Saw It Coming' },
	{ name: 'The Leyline Ledger', tagline: 'Where the Magic Flows, the News Follows' },
	// Frontier, sea & under the mountain
	{ name: 'The Borderland Bugle', tagline: 'News From Where the Maps Run Out' },
	{ name: 'The Harbour Herald', tagline: 'Tides, Trade & Tall Tales' },
	{ name: 'The Anvil & Ale', tagline: 'Hammered Out Fresh Under the Mountain' },
	{ name: 'The Thornwood Whisper', tagline: 'What the Trees Have Been Saying' },
	// A touch of other tongues
	{ name: 'Le Corbeau Courant', tagline: 'Nouvelles du Royaume et d’Au-Delà' },
	{ name: 'Der Drachenbote', tagline: 'Neues aus dem Reich, frisch vom Drachen' },
	{ name: 'Acta Arcana', tagline: 'Veritas in Atramento' },
	{ name: 'Il Grifone Volante', tagline: 'Notizie dal Cielo e dalla Terra' },
];

// ── Dates ──

const WEEKDAYS = ['Moonday', 'Tideday', 'Windsday', 'Thornsday', 'Fireday', 'Starday', 'Sunsday'];
export const MONTHS = [
	'Deepwinter', 'Thawmoon', 'Seedtime', 'Rainmoon', 'Blossomtide', 'Highsun',
	'Midsummer', 'Goldenreap', 'Harvestmoon', 'Leaffall', 'Frostfall', 'Longnight',
];
const RULERS = ['King Aldric', 'Queen Maelis', 'the Lich-Regent', 'the Merchant Council', 'High Priestess Ysolde', 'the Boy-King Tamsin'];

const ordinal = (n: number) => {
	const teen = n % 100 >= 11 && n % 100 <= 13;
	return n + (teen ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'));
};

export function randomDate(): string {
	const day = pick(WEEKDAYS);
	const date = ordinal(between(1, 28));
	const month = pick(MONTHS);
	return pick([
		() => `${day}, the ${date} of ${month}`,
		() => `${day}, the ${date} of ${month}, Year ${between(300, 1499)}`,
		() => `${day}, ${date} ${month}, in the ${ordinal(between(2, 40))} Year of ${pick(RULERS)}`,
		() => `The ${date} Day of ${month}`,
	])();
}

// ── Issue numbers ──

const roman = (n: number) =>
	(
		[[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
		 [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']] as const
	).reduce((out, [value, letters]) => {
		while (n >= value) {
			out += letters;
			n -= value;
		}
		return out;
	}, '');

export const randomIssue = () => `Vol. ${roman(between(1, 400))} — No. ${between(1, 365)}`;

// ── Prices ──

const PRICES = [
	'Two Coppers',
	'One Copper Penny',
	'Half a Silver',
	'Three Coppers (Four in Wet Weather)',
	'Free to the Literate',
	'One Copper, or a Good Rumour',
	'Two Coppers; Guild Members One',
	'One Silver (Includes Curse Insurance)',
	'Two Coppers or Five Bent Nails',
	'Pay What You Fear',
	'One Copper; Goblins Two',
	'Gratis by Order of the Mayor',
	'Two Coppers. No Gold Teeth Accepted.',
	'Three Acorns (Wood Elves Only)',
	'A Copper and a Kind Word',
	'One Dragon Scale (or Equivalent)',
];

export const randomPrice = () => pick(PRICES);
