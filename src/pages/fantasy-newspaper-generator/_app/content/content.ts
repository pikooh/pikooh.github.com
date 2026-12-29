import type { AdvertType, ArticleType } from './types';

export const ARTICLES: ArticleType[] = [
  {
    kicker: 'Taverns',
    title: 'Trollskull Manor to Reopen',
    text: `The long-derelict tavern in Trollskull Alley will open its doors again under new management, promising affordable ale and cured meats. The owner of nearby Frewn's Brews reluctantly agreed that competition is good for the customers. "I wish them all the luck they deserve," he added, before closing his shutters rather firmly`
  },
  {
    kicker: 'Nature',
    title: "City in Bloom After Druid's Midnight Sowing",
    text: `Some residents woke this morning to find [TOWN] overgrown with plants. Poppies line the gutters, roses climb the guildhalls, and wild onions have sprouted between the cobbles of the market square. The blooms are blamed on an unknown druid seen scattering seeds. The local chapter of the Emerald Enclave called it "a gift to the city." The Carters' Guild disagrees: deliveries are running days behind, as horses stop at every flowerbed to eat. "I haven't moved a cart in three hours," said one driver. "And the horse smells of onions."`
  },
];
export const getRandomArticle = () => {
  const list = ARTICLES;
  const random = Math.floor(Math.random() * list.length);
  return list[random];
}

export const ADVERTS: AdvertType[] = [
  {
    title: "Granny's Loving Childcare",
    text: 'Gentle old lady offers babysitting. Warm hearth, gingerbread, and plenty of food provided. Children of all sizes welcome.',
    footer: 'The old hut in the bog. Please do not litter on the way.',
  },
  {
    title: 'Kombucha - the healthy new drink!',
    text: 'Fresh from the exotic lands of Chult, brewed by the finest druid in [TOWN]. All the cool kids drink it.',
    footer: 'Chultskull Manor, ask for Ech.',
  },
  {
    title: 'Jenkins for City Council',
    text: 'Unlike his opponent, L. Jenkins does not hesitate and jumps headfirst into action - exactly what [TOWN] needs! Vote for Jenkins today!',
    footer: 'Paid for by Jenkins for City Council',
  }
]
export const getRandomAdvert = () => {
  const list = ADVERTS;
  const random = Math.floor(Math.random() * list.length);
  return list[random];
}


export const NEWSPAPER_TITLES = [
  'The Daily Grimoire',
  'Waterdeep Gazette',
  "Baldur's Gazette",
  "The Times of Faerun",
  "Sword Coast Inquirer",
  "Sword Coast Sentinel",
  "The Observer",
  "Baldur's Gate Bugle",
  "Faerun Today",
  "Sword Coast Scryer",
  "Zone of Truth",
  "Explorer News",
  "Adventure Times",
  "Morning Star Daily",
  "The Echo Observer",
  "Underdark Unfiltered",
  "Emerald Express",
  "Tiefling Times",
  "The Daily Dragon",
  "The Jaunty Journal",
  "Chult Journal",
  "Gazer Gazette",
  "The News.",
];
export const getRandomPageTitle = () => {
  const list = NEWSPAPER_TITLES;
  const random = Math.floor(Math.random() * list.length);
  return list[random];
}
