// Random suggestions for the masthead (the 🎲 buttons in the edit pane), for each style.

import { THEMES, randomPaper, type Masthead, type Paper, type Theme } from './model';
import { MASTHEAD_DEFAULT } from './templates';

const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
const between = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

/** Calls `make` until it comes up with something other than `current`. */
export function another(make: () => string, current: string): string {
	for (let i = 0; i < 20; i++) {
		const next = make();
		if (next !== current) return next;
	}
	return make();
}

/** Names for the paper, each with a motto to match, for every style (see THEMES). */
export const MASTHEAD_SUGGESTIONS: Record<Theme, { name: string; tagline: string }[]> = {
	classic: [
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
		// Frontier & under the mountain
		{ name: 'The Borderland Bugle', tagline: 'News From Where the Maps Run Out' },
		{ name: 'The Harbour Herald', tagline: 'Tides, Trade & Tall Tales' },
		{ name: 'The Anvil & Ale', tagline: 'Hammered Out Fresh Under the Mountain' },
		// A touch of other tongues
		{ name: 'Le Corbeau Courant', tagline: 'Nouvelles du Royaume et d’Au-Delà' },
		{ name: 'Der Drachenbote', tagline: 'Neues aus dem Reich, frisch vom Drachen' },
		{ name: 'Acta Arcana', tagline: 'Veritas in Atramento' },
		{ name: 'Il Grifone Volante', tagline: 'Notizie dal Cielo e dalla Terra' },
	],
	elven: [
		{ name: 'The Silverleaf Gazette', tagline: 'Starlight Tidings From the Everwood' },
		{ name: 'The Evenstar Herald', tagline: 'Borne on the Western Wind' },
		{ name: 'The Silver Bough', tagline: 'Old as the Trees, Fresh as the Dew' },
		{ name: 'The Starlit Scroll', tagline: 'Writ by Moonlight, Read by Morning' },
		{ name: 'The Willowmere Chronicle', tagline: 'A Long Memory for a Short-Lived World' },
		{ name: 'Leaves of the Elder Wood', tagline: 'News From Beneath the Canopy' },
		{ name: 'The Gilded Lyre', tagline: 'Song, Story & Sundry Tidings' },
		{ name: 'The Moonwell Mirror', tagline: 'Reflecting Upon Events Since the First Dawn' },
		{ name: 'The Dewdrop Courier', tagline: 'Swift as a Hart, Light as Morning Mist' },
		{ name: 'The Thornwood Whisper', tagline: 'What the Trees Have Been Saying' },
		{ name: 'The Sylvaren Sentinel', tagline: 'Watchful Since Before Your Grandfather’s Grandfather' },
		{ name: 'The Twilight Annals', tagline: 'For Readers With Several Centuries to Spare' },
		{ name: 'The Hidden Glade', tagline: 'You Did Not Find Us. We Allowed It.' },
	],
	rough: [
		{ name: 'Da Bonecrusher Bugle', tagline: 'Smash First, Read Later' },
		{ name: 'The Rusty Cutlass Crier', tagline: 'Yo-Ho-Ho and All That' },
		{ name: 'The Bilge Rat', tagline: 'Sunk Low, Read Wide' },
		{ name: 'The Grimtusk Grunt', tagline: 'Words Iz for Weaklings (Read Anyway)' },
		{ name: 'The Black Spot', tagline: 'If You’re Reading This, It’s Too Late' },
		{ name: 'The Plank', tagline: 'News That Walks Itself Off' },
		{ name: 'Da Big Shout', tagline: 'LOUDER THAN YOUR WARCHIEF' },
		{ name: 'The Scuttlebutt', tagline: 'All the Gossip Fit to Drink' },
		{ name: 'The Mudfang Messenger', tagline: 'Delivered by Boar, Mostly Intact' },
		{ name: 'The Jolly Despatch', tagline: 'Printed at Sea, Dried in Port' },
		{ name: 'The Broken Tusk', tagline: 'Bite-Sized News for Big Brutes' },
		{ name: 'Davy’s Locker Ledger', tagline: 'Deep News From the Deep' },
		{ name: 'The Gallows Gazette', tagline: 'All the News That’s Fit to Hang' },
	],
};

// ── Dates ──

/** Each style counts the days its own way. Months are listed in order (Next issue rolls over to the next one). */
export const CALENDARS: Record<Theme, { weekdays: string[]; months: string[] }> = {
	classic: {
		weekdays: ['Moonday', 'Tideday', 'Windsday', 'Thornsday', 'Fireday', 'Starday', 'Sunsday'],
		months: [
			'Deepwinter', 'Thawmoon', 'Seedtime', 'Rainmoon', 'Blossomtide', 'Highsun',
			'Midsummer', 'Goldenreap', 'Harvestmoon', 'Leaffall', 'Frostfall', 'Longnight',
		],
	},
	elven: {
		weekdays: ['Starrise', 'Dewfall', 'Leafsong', 'Moonwhisper', 'Silverbough', 'Eventide', 'Starsdeep'],
		months: [
			'Firstlight', 'Snowmelt', 'Greenbud', 'Blossomwind', 'Highleaf', 'Longday',
			'Goldenshade', 'Ripening', 'Leafturn', 'Mistfall', 'Starfrost', 'Deepdream',
		],
	},
	rough: {
		weekdays: ['Smashday', 'Grubday', 'Raidsday', 'Grogday', 'Bashday', 'Lootday', 'Sleepday'],
		months: [
			'Mudmonth', 'Frostbite', 'Ratmonth', 'Rainrot', 'Stinkbloom', 'Sunburn',
			'Bloodmoon', 'Fattening', 'Grabharvest', 'Rotfall', 'Gnawmonth', 'Longdark',
		],
	},
};
const RULERS = ['King Aldric', 'Queen Maelis', 'the Lich-Regent', 'the Merchant Council', 'High Priestess Ysolde', 'the Boy-King Tamsin'];

const ordinal = (n: number) => {
	const teen = n % 100 >= 11 && n % 100 <= 13;
	return n + (teen ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'));
};

const ELVEN_ERAS = ['the Long Watch', 'the Silver Dawn', 'the Second Song', 'the Sundering', 'the Quiet Stars'];
const ROUGH_YEARS = ['the Broken Tusk', 'the Sunk Galleon', 'the Angry Boar', 'the Third Mutiny', 'the Burned Mill', 'Too Much Grog'];

export function randomDate(theme: Theme): string {
	const { weekdays, months } = CALENDARS[theme];
	const day = pick(weekdays);
	const date = ordinal(between(1, 28));
	const month = pick(months);
	const formats: Record<Theme, (() => string)[]> = {
		classic: [
			() => `${day}, the ${date} of ${month}`,
			() => `${day}, the ${date} of ${month}, Year ${between(300, 1499)}`,
			() => `${day}, ${date} ${month}, in the ${ordinal(between(2, 40))} Year of ${pick(RULERS)}`,
			() => `The ${date} Day of ${month}`,
		],
		elven: [
			() => `${day}, the ${date} of ${month}`,
			() => `The ${date} of ${month}, in the ${ordinal(between(400, 3200))} Year of ${pick(ELVEN_ERAS)}`,
			() => `${day}, ${date} ${month}, as the Stars Turn`,
		],
		rough: [
			() => `${day}, the ${date} of ${month}`,
			() => `${day}, ${month} the ${date} (Probably)`,
			() => `The ${date} Day of ${month}, Year of ${pick(ROUGH_YEARS)}`,
			() => `${day}, the ${date} of ${month}, ${between(2, 30)} Moons Since the Big Fight`,
		],
	};
	return pick(formats[theme])();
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

/** The last number is the issue: Next issue counts it up (see editions.ts). */
export function randomIssue(theme: Theme): string {
	const n = between(1, 365);
	const formats: Record<Theme, (() => string)[]> = {
		classic: [() => `Vol. ${roman(between(1, 400))} — No. ${n}`],
		elven: [() => `Scroll ${roman(between(1, 900))} — Leaf ${n}`, () => `The ${roman(between(100, 3000))} Telling — Verse ${n}`],
		rough: [() => `Issue Nº ${n} (We Lost the Others)`, () => `Number ${n}, Probably`, () => `Rag Nº ${n}`],
	};
	return pick(formats[theme])();
}

// ── Prices ──

export const PRICES: Record<Theme, string[]> = {
	classic: [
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
		'A Copper and a Kind Word',
		'One Dragon Scale (or Equivalent)',
	],
	elven: [
		'One Silver Leaf',
		'Two Moonpennies',
		'A Song, Freely Given',
		'Free to Friends of the Forest',
		'Three Acorns',
		'One Silver Leaf; Humans Two',
		'One Silver Leaf, or a Poem of Merit',
		'Half a Moonpenny',
		'A Single Pearl (or Equivalent)',
		'Freely Given Beneath the Stars',
	],
	rough: [
		'One Tooth (Someone Else’s)',
		'Two Coppers or We Take Yer Boots',
		'Free. Now Run.',
		'Three Rat Tails',
		'One Shiny Thing',
		'A Mug of Grog',
		'Whatever’s in Yer Pockets',
		'Two Coppers. Pirates Pay Double.',
		'One Doubloon (Bitten)',
		'Five Fish Heads',
		'A Copper, or a Fight',
	],
};

export const randomPrice = (theme: Theme) => pick(PRICES[theme]);

// ── Switching styles ──

const inOtherStyle = <T,>(lists: Record<Theme, readonly T[]>, to: Theme, test: (item: T) => boolean) =>
	(Object.keys(lists) as Theme[]).some((theme) => theme !== to && lists[theme].some(test));

/**
 * The masthead, made to suit another style: whatever still came from the 🎲 of another style gets
 * one of this style's. A name or price the DM wrote stays; a date moves to the same day in this
 * style's calendar ("Fireday, the 3rd of Harvestmoon" → "Silverbough, the 3rd of Leafturn").
 * Returns only what changes, or null.
 */
export function restyleMasthead(masthead: Masthead, to: Theme): Partial<Masthead> | null {
	const changes: Partial<Masthead> = {};
	const isName = (s: { name: string }) => s.name === masthead.name;
	if (inOtherStyle(MASTHEAD_SUGGESTIONS, to, isName) && !MASTHEAD_SUGGESTIONS[to].some(isName)) {
		const pick_ = pick(MASTHEAD_SUGGESTIONS[to]);
		changes.name = pick_.name;
		const ownMotto = masthead.tagline.trim() !== '' && !inOtherStyle(MASTHEAD_SUGGESTIONS, to, (s) => s.tagline === masthead.tagline);
		if (!ownMotto) changes.tagline = pick_.tagline;
	}
	const isPrice = (p: string) => p === masthead.price;
	if (inOtherStyle(PRICES, to, isPrice) && !PRICES[to].some(isPrice)) changes.price = randomPrice(to);

	let date = masthead.date;
	for (const [theme, calendar] of Object.entries(CALENDARS) as [Theme, (typeof CALENDARS)[Theme]][]) {
		if (theme === to) continue;
		for (const key of ['weekdays', 'months'] as const) {
			calendar[key].forEach((word, i) => {
				date = date.replace(new RegExp(`\\b${word}\\b`), CALENDARS[to][key][i]);
			});
		}
	}
	if (date !== masthead.date) changes.date = date;
	return Object.keys(changes).length ? changes : null;
}

// ── A whole new paper ──

/**
 * The big 🎲 Randomize: new stories, plus a random style, column count and masthead (in that style).
 * Print size, "too long?" and the DM's names stay.
 */
export function randomEdition(base: Paper): Paper {
	const theme = pick(THEMES).id;
	const columnCount = pick([2, 3] as const);
	const { name, tagline } = pick(MASTHEAD_SUGGESTIONS[theme].filter((s) => s.name !== base.masthead.name));
	const masthead = { name, tagline, issue: randomIssue(theme), date: randomDate(theme), price: randomPrice(theme) };
	return randomPaper({ ...base, theme, columnCount, masthead });
}
