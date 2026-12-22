// Turning one issue of the paper into the next.

import type { Paper } from './model';
import { CALENDARS } from './suggestions';

/** "Vol. CCXIV — No. 17" → "Vol. CCXIV — No. 18" (the last number goes up by one). */
export function nextIssueNumber(issue: string): string {
	const numbers = [...issue.matchAll(/\d+/g)];
	const last = numbers.at(-1);
	if (!last) return issue;
	const at = last.index!;
	return issue.slice(0, at) + (Number(last[0]) + 1) + issue.slice(at + last[0].length);
}

const ordinal = (n: number) => {
	const teen = n % 100 >= 11 && n % 100 <= 13;
	return n + (teen ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'));
};

/**
 * One week later (it's a weekly paper; the weekday stays the same): "Fireday, the 3rd of Harvestmoon"
 * → "Fireday, the 10th of Harvestmoon". Months have 28 days; after the last month, a "Year N" goes up.
 * Months come from any style's calendar. Dates it can't read are left alone.
 */
export function nextWeekDate(date: string): string {
	const day = date.match(/\b(\d{1,2})(st|nd|rd|th)\b/i);
	if (!day) return date;
	let n = Number(day[1]) + 7;
	let result = date;
	if (n > 28) {
		n -= 28;
		const months = Object.values(CALENDARS)
			.map((c) => c.months)
			.find((list) => list.some((m) => new RegExp(`\\b${m}\\b`).test(date)));
		const monthIndex = months?.findIndex((m) => new RegExp(`\\b${m}\\b`).test(date)) ?? -1;
		if (months && monthIndex !== -1) {
			const next = months[(monthIndex + 1) % months.length];
			result = result.replace(new RegExp(`\\b${months[monthIndex]}\\b`), next);
			if (monthIndex === months.length - 1) result = result.replace(/\bYear (\d+)/, (_, y) => `Year ${Number(y) + 1}`);
		}
	}
	return result.replace(day[0], ordinal(n));
}

/** The next issue: same paper, layout and names; the number goes up and the date moves on a week. */
export function nextIssue(paper: Paper): Paper {
	const copy = structuredClone(paper);
	copy.masthead.issue = nextIssueNumber(paper.masthead.issue);
	copy.masthead.date = nextWeekDate(paper.masthead.date);
	return copy;
}
