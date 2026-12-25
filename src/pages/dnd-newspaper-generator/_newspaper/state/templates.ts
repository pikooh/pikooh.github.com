// Pre-made content for the newspaper generator.
// Placeholders in [BRACKETS] are meant to be overwritten by the DM.
// Any [NAME] from the Names list (e.g. [TOWN]) is filled in when the paper is shown.

export type BlockType = 'article' | 'notice' | 'ad' | 'horoscope' | 'forecast' | 'wanted' | 'image' | 'space';
export type Variant = 'plain' | 'boxed' | 'shaded';

export interface Item {
	label: string;
	text: string;
}

/** How an image is printed. */
export type ImageTone = 'colour' | 'greyscale' | 'sepia' | 'bw';

/** An uploaded picture, stored inline as a (downscaled) data URL so it's saved with the paper. */
export interface BlockImage {
	src: string;
	w: number;
	h: number;
}

export interface BlockContent {
	kicker?: string;
	title: string;
	body?: string;
	footer?: string;
	items?: Item[];
	image?: BlockImage;
	tone?: ImageTone;
	/** Empty space: how tall it is, in px on the sheet (see SPACE_SIZES). */
	height?: number;
}

export interface Template extends BlockContent {
	type: BlockType;
	variant?: Variant;
}

export interface LeadContent {
	kicker: string;
	headline: string;
	subhead: string;
	byline: string;
	body: string;
}

export const TYPE_LABELS: Record<BlockType, string> = {
	article: 'Article',
	notice: 'Notice',
	ad: 'Advert',
	horoscope: 'Horoscope',
	forecast: 'Forecast',
	wanted: 'Wanted',
	image: 'Image',
	space: 'Empty space',
};

export const TYPE_PLURALS: Record<BlockType, string> = {
	article: 'Articles',
	notice: 'Notices',
	ad: 'Adverts',
	horoscope: 'Horoscopes',
	forecast: 'Forecasts',
	wanted: 'Wanted posters',
	image: 'Images',
	space: 'Empty spaces',
};

/** "a notice", "an advert": for sentences like "Choose an advert". */
export const TYPE_NOUNS: Record<BlockType, string> = {
	article: 'an article',
	notice: 'a notice',
	ad: 'an advert',
	horoscope: 'a horoscope',
	forecast: 'a forecast',
	wanted: 'a wanted poster',
	image: 'an image',
	space: 'an empty space',
};

export const BLOCK_TYPES = Object.keys(TYPE_LABELS) as BlockType[];

export const BLANKS: Record<BlockType, Template> = {
	article: { type: 'article', kicker: '', title: '', body: '' },
	notice: { type: 'notice', title: '', body: '' },
	ad: { type: 'ad', title: '', body: '', footer: '' },
	horoscope: {
		type: 'horoscope',
		title: 'The Stars Foretell',
		items: [
			{ label: 'The Wyvern', text: '' },
			{ label: 'The Lantern', text: '' },
			{ label: 'The Owlbear', text: '' },
		],
	},
	forecast: {
		type: 'forecast',
		title: 'Weather & Arcane Forecast',
		items: [
			{ label: 'Today', text: '' },
			{ label: 'Tonight', text: '' },
			{ label: 'Ley lines', text: '' },
		],
	},
	wanted: { type: 'wanted', kicker: 'WANTED', title: '', body: '', footer: 'Reward: ' },
	image: { type: 'image', title: '', footer: '', tone: 'greyscale' },
	// Left blank for the DM: handwriting, invisible ink, a glued-in map...
	space: { type: 'space', title: '', height: 200 },
};

export const MASTHEAD_DEFAULT = {
	name: 'The Daily Grimoire',
	tagline: "All the News That's Fit to Scry",
	issue: 'Vol. CCXIV - No. 17',
	date: 'Fireday, the 3rd of Harvestmoon',
	price: 'Two Coppers',
};

export const LEADS: LeadContent[] = [
	{
		kicker: 'Extra! Extra!',
		headline: 'Dragon Sighted Over [TOWN]',
		subhead: 'Farmers report scorched barns and missing sheep; Mayor urges calm, purchases fireproof hat',
		byline: 'By Pell Quickquill, Staff Scribe',
		body: 'Residents of the eastern farmsteads awoke yesterday to a sky darkened by enormous wings. Witnesses describe a beast "the size of the temple, and twice as angry," circling the hills three times before vanishing into the clouds toward the old mountain pass.\n\nBy morning, eleven sheep, two barns and one prize-winning hay bale had been lost. The Town Watch has doubled its patrols, though Captain Ostrava admitted that "doubling zero dragon-fighters is still zero dragon-fighters."\n\nOld Mother Hennet, who claims to remember the last dragon, insists the creature was "looking for something it lost." When asked what, she would only say: "Ask the Baron what his grandfather dug up."',
	},
	{
		kicker: 'Scandal at the Palace',
		headline: 'Royal Crown Stolen From Sealed Vault',
		subhead: 'Guards swear no one entered; the only clue a single black feather',
		byline: 'By our Court Correspondent',
		body: `The Crown of Seven Stars, heirloom of the ruling house for nine generations, has vanished from the royal vault. The vault's three locks, two wards and one extremely bored ogre were all found intact.\n\nInvestigators recovered a single black feather from the velvet cushion where the crown once rested. Royal ornithologists say it belongs to no bird they recognise.\n\nThe Chancellor has offered a generous reward for its return, "no questions asked, at least not immediately." The coronation of the young prince is scheduled for the end of the month.`,
	},
	{
		kicker: 'Deep Trouble',
		headline: 'Mine Collapse Reveals Ancient Door',
		subhead: 'Dwarven engineers refuse to open it: "Something knocked back," says foreman',
		byline: 'By Durgin Ashbeard, Mining Desk',
		body: `A cave-in at the Glimmerdeep silver mine has exposed a massive stone door carved with symbols no living scholar can read. Miners report the door is warm to the touch and hums faintly at night.\n\nForeman Bruna Hammerhand has halted all work. "We knocked once, polite-like," she told this paper. "Something knocked back. Three times. Then it scratched."\n\nThe Academy of Lore has dispatched a scholar to investigate, while the mine's owners are reportedly seeking "brave, expendable persons" to accompany the expedition.`,
	},
	{
		kicker: 'Election Crisis',
		headline: 'Mayor Vanishes on Eve of Election',
		subhead: 'Office found locked from the inside; desk covered in sand from a desert hundreds of miles away',
		byline: 'By Pell Quickquill, Staff Scribe',
		body: `Mayor Edrik Fallowmere was last seen entering his office at dusk on Moonday, carrying what clerks describe as "a small, very heavy box." By morning, the door was still locked from the inside, the windows barred, and the mayor gone.\n\nHis desk was covered in fine red sand. The Wizards' Guild confirms the sand is from the Burning Wastes.\n\nThe election will proceed as planned. The mayor's only rival, merchant prince Varro Quill, has expressed "deep concern" and has scheduled a victory celebration.`,
	},
	{
		kicker: 'Amphibian Alarm',
		headline: 'Plague of Frogs Strikes Market Square',
		subhead: `Wizards' Guild denies involvement "for the third time this month"`,
		byline: 'By Marisol Venn, City Desk',
		body: `Shortly after the noon bell, an estimated four thousand frogs fell from a cloudless sky onto the market square of [TOWN]. Several stalls were overturned and one fishmonger is reported to be "deeply confused about his inventory."\n\nThe Wizards' Guild issued a statement within the hour denying all responsibility. Curiously, many of the frogs appear to wear tiny silver rings, each engraved with a single letter.\n\nCitizens are asked to bring any rings to the Town Hall, where a clerk is attempting to spell out the message.`,
	},
	{
		kicker: 'Glory Awaits',
		headline: 'Grand Tourney Announced: 1,000 Gold to the Victor',
		subhead: 'Champions from across the realm expected; organisers "mostly sure" the arena is safe',
		byline: 'By Sir Reginald Pumm (ret.), Sports',
		body: `The Duke has announced a Grand Tourney to be held at the end of the month, with contests of arms, archery, riddles and "one surprise event which we cannot legally describe in print."\n\nThe grand prize is one thousand gold crowns and a seat at the Duke's table. Entry is open to all, regardless of birth, species or number of heads.\n\nThis paper notes that the last three tourney champions have all left town shortly after their victory, and none have written home.`,
	},
	{
		kicker: 'Mystery on the Coast',
		headline: 'Strange Lights in the Old Lighthouse',
		subhead: 'Abandoned for forty years, the tower now shines green every night at midnight',
		byline: 'By Tomas Wavecrest, Harbour Desk',
		body: 'Fishermen of [TOWN] report that the long-abandoned lighthouse on Gull Rock has begun to shine again, with a sickly green light that sweeps not the sea but the town itself.\n\nThree ships have run aground in the past week, their captains claiming they were "following the light home." None remember the voyage.\n\nThe harbourmaster has forbidden all boats from approaching the rock. Several have approached anyway.',
	},
	{
		kicker: 'Rumours of War',
		headline: 'Border Fort Falls Silent',
		subhead: 'No word from the garrison at Greywatch in nine days; relief column departs at dawn',
		byline: 'By our Military Correspondent',
		body: 'The fortress of Greywatch, guardian of the northern pass, has sent no messenger, no raven and no signal fire in over a week. A patrol sent to investigate has also failed to return.\n\nThe Lord Marshal assures the public that there is "no cause for alarm" and that the silence is "almost certainly the weather." The weather has been fine.\n\nThe relief column is seeking volunteers with experience in "unusual situations." Pay is double the usual rate. Inquire at the barracks.',
	},
];

export const BLOCKS: Template[] = [
	// ── Articles ────────────────────────────────────────────────
	{
		type: 'article',
		kicker: 'Crime',
		title: 'Bakery Fire Ruled "Suspicious"',
		body: 'The Golden Crust bakery burned to the ground on Tuesday night. Investigators found the ovens cold and the doors chained shut - from the outside. Owner Hilda Brannock was not harmed, but refuses to say who she owed money to.',
	},
	{
		type: 'article',
		kicker: 'Taverns',
		title: 'Trollskull Manor to Reopen',
		body: `The long-derelict tavern in Trollskull Alley will open its doors again under new management, promising affordable ale and cured meats. The owner of nearby Frewn's Brews reluctantly agreed that competition is good for the customers. "I wish them all the luck they deserve," he added, before closing his shutters rather firmly`,
	},
	{
		type: 'article',
		kicker: 'Pets',
		title: 'Missing Cat Found, Has Too Many Legs',
		body: 'Little Tibbles, lost for a week, has returned home to the Pemberton family. The family reports that Tibbles now has six legs, flickers when looked at directly, and appears to be in two places at once. "We love him all the same," said young Agatha Pemberton.',
	},
	{
		type: 'article',
		kicker: 'Public Warning',
		title: "Alchemists' Guild Recalls Healing Potions",
		body: 'The Guild of Alchemists has recalled all red potions sold since the first of the month after several customers were briefly transformed into newts. A guild spokesman blamed "a supplier issue" and declined to name the supplier.',
	},
	{
		type: 'article',
		kicker: 'Curiosities',
		title: 'Horse Dispute Settled After Three Years, Two Tails',
		body: `A long-running quarrel between a local wizard and a retired fighter ended this week. The pair, who each own a horse, had been unable to tell the animals apart. The wizard's solution, removing his horse's tail, held until the fighter's horse lost its own tail in an unrelated cart accident. Desperate, the two finally consulted a passing barbarian. "You're a right pair of fools," he told them. "Anyone can see the black one is three inches taller than the white one." Both men have declined to comment.`,
	},
	{
		type: 'article',
		kicker: 'City Watch',
		title: 'Warehouse Raid Nets One Barbarian, No Potatoes',
		body: `Three suspects fleeing the City Guard on Tuesday took refuge in an abandoned warehouse by the docks. Captain Walker's search found three large sacks on the floor. A physical inspection of the first two sacks produced barking and meowing, respectively. Both were recorded as stray animals and left undisturbed. Upon inspection of the third sack, its contents identified themselves as "Potatoes!" A barbarian is now in custody. The dog and the cat remain at large.`,
	},
	{
		type: 'article',
		kicker: 'Nature',
		title: "City in Bloom After Druid's Midnight Sowing",
		body: `Residents woke this week to find [TOWN] overgrown with flowers. Poppies line the gutters, roses climb the guildhalls, and wild onions have sprouted between the cobbles of the market square. The blooms are blamed on an unknown druid seen scattering seeds. The local chapter of the Emerald Enclave called it "a gift to the city." The Carters' Guild disagrees: deliveries are running days behind, as horses stop at every flowerbed to eat. "I haven't moved a cart in three hours," said one driver. "And the horse smells of onions."`,
	},
	{
		type: 'article',
		kicker: 'Arts & Culture',
		title: 'Local Bard Banned From Every Tavern in [TOWN]',
		body: `Famed lute-player Jasper Silvertongue has been banned from all nineteen taverns in town after his new ballad, "The Mayor's Secret," caused three brawls and one resignation. Jasper insists every word is true and has promised a second verse.`,
	},
	{
		type: 'article',
		kicker: 'Labour',
		title: 'Sewer Workers Strike Over "Unreasonable Number of Oozes"',
		body: 'Members of the Honourable Guild of Sewermen have laid down their shovels, citing a sharp rise in oozes, rat swarms and "a voice in the dark that knows our names." The city council calls the demands excessive. The smell is getting worse.',
	},
	{
		type: 'article',
		kicker: 'Mystery',
		title: 'Graveyard Reports Unusual Vacancy',
		body: `The groundskeeper of Saint Aldric's cemetery found six graves empty on Wednesday morning. The coffins were opened from the inside. The Temple of the Dawn has offered to bless the cemetery "at a modest fee."`,
	},
	{
		type: 'article',
		kicker: 'Trade',
		title: 'Merchant Caravan Overdue From the East',
		body: "The spice caravan of the Tessaly Trading Company is now twelve days overdue. Prices for pepper and saffron have tripled. The company is offering a handsome sum to anyone willing to ride east and discover the caravan's fate.",
	},
	{
		type: 'article',
		kicker: 'Politics',
		title: 'Council Debates Tax on Adventuring Parties',
		body: 'A proposed "Hero Levy" would charge adventurers one silver per head per dungeon entered, plus a tithe on all loot. Councillor Morwen argued that "these people break things." Several adventurers in the gallery broke things in protest.',
	},
	{
		type: 'article',
		kicker: 'Curiosities',
		title: "Wizard's Tower Moves Three Feet to the Left",
		body: 'Neighbours of the reclusive wizard Orlemund report that his tower has moved three feet to the left overnight, crushing a hedge. The wizard has not been seen for a month. His mail is piling up, and some of it is ticking.',
	},
	{
		type: 'article',
		kicker: 'Harbour',
		title: 'Fishermen Haul in a Bell That Rings by Itself',
		body: 'The crew of the Salty Maiden pulled a barnacled bronze bell from the deep on Seaday. The bell rings every night at exactly the third hour, though no one touches it. The temple bell of the drowned village of Lowmere has been missing for a century.',
	},
	{
		type: 'article',
		kicker: 'Business',
		title: 'Retired Adventurer Opens "Museum of Things That Almost Killed Me"',
		body: 'Gorvin the Bold has opened a museum displaying souvenirs from forty years of adventuring, including a mimic (sedated), a cursed sword (labelled "do not touch") and a map he insists leads to "the one that got away."',
	},
	{
		type: 'article',
		kicker: 'Agriculture',
		title: 'Prize Pumpkin Stolen Days Before Harvest Fair',
		body: `Widow Marsh's giant pumpkin, "Big Bertha," a favourite to win the Harvest Fair, has been stolen from her garden. Drag marks lead toward the woods. The tracks stop abruptly in a perfect circle of mushrooms.`,
	},

	// ── Notices ─────────────────────────────────────────────────
	{
		type: 'notice',
		title: 'LOST BOOT',
		body: 'One (1) left boot of elvenkind. Owner would like it back before attempting to sneak anywhere. Inquire at the Rusty Anchor.',
	},
	{
		type: 'notice',
		title: 'Road Closure',
		body: 'The north road is closed until further notice due to ongoing negotiations with the bridge troll. Travellers are advised to bring goats.',
	},
	{
		type: 'notice',
		title: 'Correction',
		body: `In yesterday's edition, we reported that the goblin uprising had been "quelled." It has not. We regret the error.`,
	},
	{
		type: 'notice',
		title: 'Erratum',
		body: "Yesterday's horoscope was meant for today's edition. The astrologer responsible did not see it coming.",
	},
	{
		type: 'notice',
		title: 'No Bell prize',
		body: 'The Jesters Association will hold its annual Knock-Knock Joke competition in the market square today.',
	},
	{
		type: 'notice',
		title: 'Personal',
		body: 'To the stranger in the green cloak at the Rusty Anchor: you dropped something. I kept it. Meet me where the river forks.',
	},
	{
		type: 'notice',
		title: 'Obituary',
		body: 'Bartholomew "Bart" Hollowell, adventurer, died on Moonday. This is his third obituary this year. The family requests no flowers, as they expect him back.',
	},
	{
		type: 'notice',
		title: 'Reward Offered',
		body: 'For information about the person or persons painting eyes on the city walls. They are getting closer to the Temple each night.',
	},
	{
		type: 'notice',
		title: 'Missed Connection',
		body: 'You, dark and handsome, were dragged away by the guards at the market square. Me, tall and beautiful with a floppy hat, screamed at them. Leave a message for JB.',
	},
	{
		type: 'notice',
		title: 'From the Gilded Lantern Theatre',
		body: 'To the young wizards and sorcerers attending our late-night performances with conjured beards and magically deepened voices: we see you. The theatre has installed a ward that detects underage patrons and alerts their parents and their academy at once. We will not say how it works. Please do not test it.',
	},
	{
		type: 'notice',
		title: 'Position Vacant',
		body: 'Town Crier wanted. Must have a loud voice, a strong stomach and no relatives. Previous crier departed suddenly.',
	},
	{
		type: 'notice',
		title: 'Temple Notice',
		body: 'The Temple of the Dawn offers healing at half price every Sunday. Resurrections by appointment only. No refunds.',
	},
	{
		type: 'notice',
		title: 'Do you look funny?',
		body: 'World-class Doppelgänger needs challenging faces to train skills. Meet me outside the main gate at noon every day.',
	},

	// ── Adverts ─────────────────────────────────────────────────
	{
		type: 'ad',
		title: "Grimble's Gently Used Gear",
		body: "Swords, shields & backpacks at bargain prices! The previous owners won't be needing them!",
		footer: "Behind the Adventurers' Guild",
	},
	{
		type: 'ad',
		title: "Granny's Loving Childcare",
		body: 'Gentle old lady offers babysitting. Warm hearth, gingerbread, and plenty of food provided. Children of all sizes welcome.',
		footer: 'The old hut in the bog. Please do not litter on the way.',
	},
	{
		type: 'ad',
		title: 'Madame Zora',
		body: 'Fortunes Told, Curses Lifted, Curses Also Placed. Discretion guaranteed.',
		footer: 'Look for the purple tent',
	},
	{
		type: 'ad',
		title: 'The Prancing Mimic Inn',
		body: 'Warm beds, hot stew, cold ale. Our furniture is 98% NOT trying to eat you!',
		footer: 'Rooms from 5 sp a night',
	},
	{
		type: 'ad',
		title: 'Torchbearers Wanted',
		body: 'Competitive pay. Hazard pay. Next-of-kin pay. No experience required (none expected).',
		footer: 'Apply to Sir Dunstan the Unlucky',
	},
	{
		type: 'ad',
		title: "Thurgood's Bags of Holding",
		body: 'Now with 30% less void! Never lose a sandwich to the endless dark again.',
		footer: 'Thurgood & Sons, Est. 812',
	},
	{
		type: 'ad',
		title: 'Kombucha - the healthy new drink!',
		body: 'Fresh from the exotic lands of Chult, brewed by the finest druid in [TOWN]. All the cool kids drink it.',
		footer: 'Chultskull Manor, ask for Ech.',
	},
	{
		type: 'ad',
		title: 'Learn Magic By Correspondence!',
		body: 'Become a wizard in 12 easy lessons. Eyebrows not guaranteed. Lesson 1 free!',
		footer: 'Write to: The Arcane Academy, Box 7',
	},
	{
		type: 'ad',
		title: "Dr. Fennick's Miracle Tonic",
		body: 'Cures gout, lycanthropy, heartbreak and baldness! Side effects may include glowing.',
		footer: '2 gp a bottle, available in all good taverns',
	},
	{
		type: 'ad',
		title: 'Ironjaw Smithy',
		body: 'We fix what dragons break. Armour dented? Sword melted? Bring it in!',
		footer: 'Forge Street, next to the well',
	},
	{
		type: 'ad',
		title: "Quillmaster's Maps",
		body: 'Accurate to within two miles or your money back!*',
		footer: '*Refunds paid to surviving next of kin',
	},
	{
		type: 'ad',
		title: 'Bramblewick Fine Teas',
		body: 'Calm your nerves after a long day of dungeon crawling. Try our new blend: "Not Haunted."',
		footer: 'Market Square, stall 14',
	},


	// ── Horoscopes ──────────────────────────────────────────────
	{
		type: 'horoscope',
		title: 'The Stars Foretell',
		items: [
			{ label: 'The Wyvern', text: 'A stranger offers you a job. While the pay might be good, the job is not.' },
			{ label: 'The Lantern', text: 'Something you lost long ago is closer than you think.' },
			{ label: 'The Twin Moons', text: 'Trust your instincts, but also trust the rope.' },
			{ label: 'The Broken Sword', text: 'An old enemy remembers you fondly. Lock your doors.' },
			{ label: 'The Owlbear', text: 'A hug solves everything this week, except the thing that matters.' },
			{ label: 'The Tower', text: 'Do not open the third door. You will know which one.' },
		],
	},
	{
		type: 'horoscope',
		title: 'Omens & Portents',
		items: [
			{ label: 'The Serpent', text: 'Your luck changes today. For better or worse.' },
			{ label: 'The Chalice', text: 'Drink deeply, but not from the silver cup.' },
			{ label: 'The Raven', text: 'A message arrives by unusual means. A swift reply is needed.' },
			{ label: 'The Anvil', text: 'Hard work pays off. Eventually. Probably.' },
			{ label: 'The Crown', text: 'Someone close to you is not who they seem.' },
			{ label: 'The Mimic', text: 'Avoid chests, doors and suspiciously convenient furniture.' },
		],
	},
	{
		type: 'horoscope',
		title: 'Celestial Counsel by Madame Zora',
		items: [
			{ label: 'The Wyvern', text: 'Gold glitters in your future. So do teeth.' },
			{ label: 'The Lantern', text: 'Walk the eastern road and you will find what you seek. Also bandits.' },
			{ label: 'The Raven', text: 'A dream will tell you a name. Write it down before breakfast.' },
			{ label: 'The Tower', text: "Climb higher than you dare. Surely you won't fall." },
			{ label: 'The Queen', text: "Go visit the healer before the thing gets worse." },
		],
	},

	// ── Forecasts ───────────────────────────────────────────────
	{
		type: 'forecast',
		title: 'Weather & Arcane Forecast',
		items: [
			{ label: 'Today', text: 'Light drizzle, clearing by noon.' },
			{ label: 'Tonight', text: 'Fog from the marshes. Do not follow the lights.' },
			{ label: 'Tomorrow', text: 'Sunny and pleasant.' },
			{ label: 'Ley lines', text: 'Moderate activity. 40% chance of wild magic surges.' },
			{ label: 'Moon', text: 'Waxing. Werewolves advised to plan ahead.' },
		],
	},
	{
		type: 'forecast',
		title: 'Tides & Planar Report',
		items: [
			{ label: 'High tide', text: 'Sixth bell, morning and evening.' },
			{ label: 'Elemental planes', text: 'Fire plane unusually close. Keep a bucket handy.' },
			{ label: 'Feywild', text: 'Veil thin near standing stones. Do not eat the berries.' },
			{ label: 'Shadowfell', text: 'Calm. Suspiciously calm.' },
			{ label: 'Void', text: 'Mostly empty.' },
		],
	},
	{
		type: 'forecast',
		title: 'Mountain Pass Report',
		items: [
			{ label: 'Snow', text: 'Heavy above the treeline.' },
			{ label: 'Avalanche risk', text: 'High. Avoid shouting and singing, especially dwarven drinking songs.' },
			{ label: 'Yeti activity', text: 'Increased. Travel in groups of four or more.' },
			{ label: 'Bandits', text: 'Mostly frozen solid, but be alert for survivors.' },
		],
	},

	// ── Wanted ──────────────────────────────────────────────────
	{
		type: 'wanted',
		kicker: 'WANTED',
		title: '"Slippery" Sal Varrow',
		body: 'For smuggling, arson and impersonating a duke, twice. Last seen near the docks. Approach with caution; carries a wand of uncertain function.',
		footer: 'Reward: 500 Gold Crowns',
	},
	{
		type: 'wanted',
		kicker: 'WANTED',
		title: 'The Grey Hands',
		body: "For highway robbery on the King's Road. Members wear grey gloves and never speak. Their leader is said to have no shadow.",
		footer: 'Reward: 50 gp per gang member',
	},
	{
		type: 'wanted',
		kicker: 'ESCAPED',
		title: '"Mr. Snuggles", a Large Owlbear',
		body: "Escaped from the Duke's Menagerie. Answers to his name. Do not attempt to hug, no matter how much he seems to want it.",
		footer: 'Reward: 200 gp - Alive & Unharmed',
	},
	{
		type: 'wanted',
		kicker: 'INFORMATION WANTED',
		title: 'Who Is the Masked Fiddler?',
		body: 'A masked figure has been seen playing the fiddle on rooftops at midnight. Everyone who hears the tune sleeps for three days.',
		footer: 'Reward: 100 gp for a name',
	},
	{
		type: 'wanted',
		kicker: 'WANTED',
		title: 'Brother Aldous, Defrocked Priest',
		body: 'For theft of holy relics from the Temple of the Dawn. Bald, scarred, smells faintly of incense and grave-dirt.',
		footer: 'Reward: 300 gp - Alive',
	},
	{
		type: 'wanted',
		kicker: 'HELP NEEDED',
		title: 'Housekeeper wanted, pays well',
		body: 'Older bachelor in remote castle needs healthy housekeeper for shopping, cleaning and other work. Cannot leave house due to light sensitivity and garlic allergies.',
		footer: 'Please apply after dusk, freshly bathed.',
	},
];
