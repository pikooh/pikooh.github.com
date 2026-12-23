// Small helpers for picking things at random, and for writing numbers. Used by the 🎲 buttons.

/** A random item of the list. */
export const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

/** A random item that isn't the current one (so a 🎲 always changes something, if it can). */
export function pickOther<T>(list: readonly T[], isCurrent: (item: T) => boolean): T {
	const others = list.filter((item) => !isCurrent(item));
	return pick(others.length ? others : list);
}

/** Calls `make` until it comes up with something other than `current` (for generated text). */
export function another(make: () => string, current: string): string {
	for (let i = 0; i < 20; i++) {
		const next = make();
		if (next !== current) return next;
	}
	return make();
}

/** A whole number from min to max, both included. */
export const between = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

/** The list in random order (a copy). */
export function shuffle<T>(list: readonly T[]): T[] {
	const a = [...list];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

/** 1 --> "1st", 2 --> "2nd", 11 --> "11th", 23 --> "23rd". */
export function ordinal(n: number): string {
	const teen = n % 100 >= 11 && n % 100 <= 13;
	return n + (teen ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'));
}
