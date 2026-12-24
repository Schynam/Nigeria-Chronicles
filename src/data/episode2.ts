import { EpisodeAct, NarrationPace } from "./episode3";

export interface Episode2Act extends EpisodeAct {
  subtitle: string;
  timeRangeLabel: string;
  plateNumber: string;
  frontTag: string;
  pullQuote: string;
  pullQuoteAttribution: string;
  marginNote: {
    label: string;
    title: string;
    year: string;
    body: string;
  };
}

export interface Episode2RegionNode {
  id: string;
  name: string;
  phonetic?: string;
  region: string;
  x: number;
  y: number;
  yearRange: string;
  role: string;
  summary: string;
  actId: string;
  jumpSec: number;
  front: "urban" | "southeast" | "excluded";
}

export interface Episode2Figure {
  id: string;
  name: string;
  phonetic: string;
  epithet: string;
  category: string;
  eraNote: string;
  location: string;
  summary: string;
  keyAction: string;
  actId: string;
  jumpSec: number;
}

export interface Episode2CliffordStat {
  label: string;
  value: string;
  detail: string;
}

export interface Episode2ComparisonRow {
  dimension: string;
  frontOne: string;
  frontTwo: string;
}

export interface Episode2Pronunciation {
  term: string;
  defaultSpoken: string;
  actLabel: string;
}

export const EPISODE_2_META = {
  seriesTitle: "Chronicles of Modern Nigeria",
  episodeNumber: "Episode 02",
  eraRange: "1914 – 1929",
  title: "Early Resistance & The Aba Women’s War",
  subtitle: "Printing presses in Lagos, the 1922 Clifford Constitution, and Ogu Umunwanyi — the women’s uprising that shook British Indirect Rule.",
  runtimeLabel: "8:45",
  totalDurationSec: 525,
  defaultVoice: "Charon" as const,
  defaultPace: "slow" as NarrationPace,
  defaultDirection:
    "Warm authoritative historical documentary narrator with deep gravitas, clear enunciation, and lingering pauses at key moments",
  nextEpisodeTeaser:
    "Episode 03 · Youth Movements & The Demand for Independence (1930–1945)",
};

export const EPISODE_2_ACTS: Episode2Act[] = [
  {
    "id": "hook",
    "indexLabel": "Prologue",
    "shortTitle": "The Hook",
    "title": "Two Fronts Against Amalgamation",
    "subtitle": "January 1914 — Twenty Million People Without a Voice",
    "eraLabel": "January 1914",
    "timeRangeLabel": "0:00 – 0:55",
    "startSec": 0,
    "endSec": 55,
    "plateSrc": "/src/assets/images/plate_01_amalgamation_1914_1797079615418.jpg",
    "plateNumber": "Plate I",
    "plateAlt": "Archival view of Lagos harbour and British colonial veranda buildings in January 1914",
    "plateCaption": "Fig. 1 — Lagos lagoon wharves and colonial administrative buildings at the dawn of the 1914 Amalgamation.",
    "frontTag": "Overview",
    "pullQuote": "He believed he could rule twenty million people through British officers, loyal Emirs, and hand-picked Warrant Chiefs—without giving ordinary Nigerians a single real voice in government. He was wrong.",
    "pullQuoteAttribution": "Episode 2 Opening · 0:00 – 0:55",
    "marginNote": {
      "label": "Accession Note 01",
      "title": "The 1914 Amalgamation",
      "year": "January 1914",
      "body": "Britain merged the Northern and Southern Protectorates into a single colony under Governor-General Frederick Lugard, extending Indirect Rule across vastly different political traditions."
    },
    "kenBurns": {
      "fromScale": 1.03,
      "toScale": 1.12,
      "fromX": -1.5,
      "toX": 1.5,
      "fromY": 0,
      "toY": -1
    },
    "displayText": "When Britain merged Northern and Southern Nigeria in January 1914, Governor Frederick Lugard assumed the hardest part was over. He believed he could rule twenty million people through British officers, loyal Emirs, and hand-picked Warrant Chiefs—without giving ordinary Nigerians a single real voice in government.\nHe was wrong. Between 1914 and 1929, resistance erupted on two completely different fronts: first through printing presses and political parties in Lagos and Calabar, and then through a massive, grass-roots uprising led by tens of thousands of women in the Southeast that forced the British Empire to rethink colonial rule forever.",
    "phoneticText": "When Britain merged Northern and Southern Nigeria in January 1914, Governor Frederick Loo-gard assumed the hardest part was over. He believed he could rule twenty million people through British officers, loyal Emirs, and hand-picked Warrant Chiefs—without giving ordinary Nigerians a single real voice in government.\nHe was wrong. Between 1914 and 1929, resistance erupted on two completely different fronts: first through printing presses and political parties in Lay-goss and Kal-ah-bar, and then through a massive, grass-roots uprising led by tens of thousands of women in the Southeast that forced the British Empire to rethink colonial rule forever.",
    "keyFigures": [
      "Overview"
    ],
    "historicalNote": "Britain merged the Northern and Southern Protectorates into a single colony under Governor-General Frederick Lugard, extending Indirect Rule across vastly different political traditions."
  },
  {
    "id": "act-1",
    "indexLabel": "Act I",
    "shortTitle": "The Lagos Press",
    "title": "The Lagos Press & Herbert Macaulay",
    "subtitle": "Printing Presses, Land Rights, and the Wizard of Kirsten Hall",
    "eraLabel": "1914–1922",
    "timeRangeLabel": "0:55 – 2:30",
    "startSec": 55,
    "endSec": 150,
    "plateSrc": "/src/assets/images/plate_02_lagos_press_macaulay_1797079615890.jpg",
    "plateNumber": "Plate II",
    "plateAlt": "Early 1920s Lagos newspaper printing press room with vintage flatbed press and stacks of broadsheets",
    "plateCaption": "Fig. 2 — Independent letterpress workshop in early 1920s Lagos, where broadsheets challenged colonial ordinances.",
    "frontTag": "Front I · Urban Press & Politics",
    "pullQuote": "Armed with printing presses, newspapers like the Lagos Weekly Record became fierce platforms attacking colonial taxation, racial discrimination in the civil service, and land seizures.",
    "pullQuoteAttribution": "Act I · Coastal Intelligentsia & Press",
    "marginNote": {
      "label": "Accession Note 02",
      "title": "The Lagos Weekly Record",
      "year": "1914–1922",
      "body": "Lugard’s Nigerian Council held no binding legislative authority. Coastal newspapers filled the civic vacuum, scrutinizing racial barriers in civil appointments and British land expropriation."
    },
    "kenBurns": {
      "fromScale": 1.04,
      "toScale": 1.13,
      "fromX": 1.5,
      "toX": -1.5,
      "fromY": 0.5,
      "toY": -1
    },
    "displayText": "In the years right after 1914, Lugard's Nigerian Council was little more than a rubber-stamp debating club. Crucial decisions about taxes, land, and laws were made exclusively by British officials.\nIn coastal cities like Lagos and Calabar, a growing class of Western-educated lawyers, doctors, teachers, and journalists refused to accept permanent second-class status. Armed with printing presses, newspapers like the Lagos Weekly Record became fierce platforms attacking colonial taxation, racial discrimination in the civil service, and land seizures.\nAt the center of this early resistance stood Herbert Macaulay—a civil engineer, journalist, and grandson of Bishop Samuel Ajayi Crowther. Macaulay championed the rights of traditional Lagos chiefs against British land takeovers, earning him the nickname \"the wizard of Kirsten Hall\" and turning him into the father of Nigerian nationalism.",
    "phoneticText": "In the years right after 1914, Lugard's Nigerian Council was little more than a rubber-stamp debating club. Crucial decisions about taxes, land, and laws were made exclusively by British officials.\nIn coastal cities like Lay-goss and Kal-ah-bar, a growing class of Western-educated lawyers, doctors, teachers, and journalists refused to accept permanent second-class status. Armed with printing presses, newspapers like the Lay-goss Weekly Record became fierce platforms attacking colonial taxation, racial discrimination in the civil service, and land seizures.\nAt the center of this early resistance stood Her-bert Mah-kaw-lay—a civil engineer, journalist, and grandson of Bishop Samuel Ah-jah-yee Crowther. Mah-kaw-lay championed the rights of traditional Lay-goss chiefs against British land takeovers, earning him the nickname \"the wizard of Kirsten Hall\" and turning him into the father of Nigerian nationalism.",
    "keyFigures": [
      "Front I · Urban Press & Politics"
    ],
    "historicalNote": "Lugard’s Nigerian Council held no binding legislative authority. Coastal newspapers filled the civic vacuum, scrutinizing racial barriers in civil appointments and British land expropriation."
  },
  {
    "id": "act-2",
    "indexLabel": "Act II",
    "shortTitle": "Clifford Constitution",
    "title": "The 1922 Clifford Constitution & First Elections",
    "subtitle": "Four Elected Seats, the £100 Franchise, and the Birth of the NNDP",
    "eraLabel": "1922 – June 1923",
    "timeRangeLabel": "2:30 – 4:15",
    "startSec": 150,
    "endSec": 255,
    "plateSrc": "/src/assets/images/plate_03_clifford_elections_1923_1797079617228.jpg",
    "plateNumber": "Plate III",
    "plateAlt": "Dignified 1923 civic gathering of West African lawyers, elders, and voters outside a Lagos colonial courthouse",
    "plateCaption": "Fig. 3 — Civic assembly outside a Lagos courthouse during Nigeria’s inaugural electoral campaign in 1923.",
    "frontTag": "Front I · Urban Press & Politics",
    "pullQuote": "For the very first time in British tropical Africa, Africans were granted the right to elect representatives to a Legislative Council.",
    "pullQuoteAttribution": "Act II · Constitutional Opening (1922–1923)",
    "marginNote": {
      "label": "Accession Note 03",
      "title": "Electoral Milestones & Catches",
      "year": "1922 – June 1923",
      "body": "Driven in part by the National Congress of British West Africa, Sir Hugh Clifford opened 4 seats (3 Lagos, 1 Calabar) but restricted ballots to men earning £100/year and excluded the entire Northern Province."
    },
    "kenBurns": {
      "fromScale": 1.03,
      "toScale": 1.13,
      "fromX": -2,
      "toX": 1,
      "fromY": 1,
      "toY": -0.5
    },
    "displayText": "By 1922, pressure from West African activists—including the National Congress of British West Africa—convinced the new Governor, Sir Hugh Clifford, that Britain needed a controlled safety valve.\nThe result was the 1922 Clifford Constitution. For the very first time in British tropical Africa, Africans were granted the right to elect representatives to a Legislative Council. Four seats were opened for election: three for Lagos and one for Calabar.\nThere were major catches. Voting was restricted to adult men who earned at least one hundred pounds a year—a fortune at the time—and the entire Northern Province was excluded from the Legislative Council, deepening the political divide created in 1914. Still, that small opening sparked a historic shift. In June 1923, Herbert Macaulay founded Nigeria’s first formal political party: the Nigerian National Democratic Party, or NNDP, which swept the Lagos seats and proved that Nigerians could organize modern electoral politics.",
    "phoneticText": "By 1922, pressure from West African activists—including the National Congress of British West Africa—convinced the new Governor, Sir Hugh Clifford, that Britain needed a controlled safety valve.\nThe result was the 1922 Clifford Constitution. For the very first time in British tropical Africa, Africans were granted the right to elect representatives to a Legislative Council. Four seats were opened for election: three for Lay-goss and one for Kal-ah-bar.\nThere were major catches. Voting was restricted to adult men who earned at least one hundred pounds a year—a fortune at the time—and the entire Northern Province was excluded from the Legislative Council, deepening the political divide created in 1914. Still, that small opening sparked a historic shift. In June 1923, Her-bert Mah-kaw-lay founded Nigeria’s first formal political party: the Nigerian National Democratic Party, or N-N-D-P, which swept the Lay-goss seats and proved that Nigerians could organize modern electoral politics.",
    "keyFigures": [
      "Front I · Urban Press & Politics"
    ],
    "historicalNote": "Driven in part by the National Congress of British West Africa, Sir Hugh Clifford opened 4 seats (3 Lagos, 1 Calabar) but restricted ballots to men earning £100/year and excluded the entire Northern Province."
  },
  {
    "id": "act-3",
    "indexLabel": "Act III",
    "shortTitle": "Warrant Chief Crisis",
    "title": "The Warrant Chief Crisis in the Southeast",
    "subtitle": "Village Consensus Versus British-Appointed Autocracy",
    "eraLabel": "1928 – Late 1929",
    "timeRangeLabel": "4:15 – 5:45",
    "startSec": 255,
    "endSec": 345,
    "plateSrc": "/src/assets/images/plate_04_southeast_village_assembly_1797079618755.jpg",
    "plateNumber": "Plate IV",
    "plateAlt": "Traditional Southeastern Nigerian village assembly square shaded by a large ancient iroko tree with clay palm oil vessels",
    "plateCaption": "Fig. 4 — Village assembly ground beneath an ancient iroko tree in Southeastern Nigeria, 1920s.",
    "frontTag": "Front II · Rural Southeast",
    "pullQuote": "Igbo, Ibibio, and neighboring communities governed themselves through village assemblies, women’s councils, and consensus rather than single autocratic kings.",
    "pullQuoteAttribution": "Act III · Structural Collision (1928–1929)",
    "marginNote": {
      "label": "Accession Note 04",
      "title": "Taxation & Palm Oil Slump",
      "year": "1928 – Late 1929",
      "body": "Direct male poll taxes introduced in 1928 collided with falling palm oil prices and the 1929 global downturn—making rumors of a direct tax on women an existential economic threat."
    },
    "kenBurns": {
      "fromScale": 1.03,
      "toScale": 1.12,
      "fromX": 1.5,
      "toX": -1.5,
      "fromY": -0.5,
      "toY": 0.5
    },
    "displayText": "While educated elites debated bills in Lagos, a far deeper crisis was boiling in the rural Southeast.\nBecause the Igbo, the Ibibio, and neighboring communities governed themselves through village assemblies, women's councils, and consensus rather than single autocratic kings, Britain's system of Warrant Chiefs was deeply unpopular. Many Warrant Chiefs abused their British-backed power—seizing property, rigging local courts, and demanding bribes.\nThen came taxation. In 1928, Britain introduced direct poll taxes on men across the Southeast. By late 1929, amid falling palm oil prices and a global economic downturn, word spread that the colonial government was preparing to count and tax women as well.",
    "phoneticText": "While educated elites debated bills in Lay-goss, a far deeper crisis was boiling in the rural Southeast.\nBecause the Igbo, the Ibibio, and neighboring communities governed themselves through village assemblies, women's councils, and consensus rather than single autocratic kings, Britain's system of Warrant Chiefs was deeply unpopular. Many Warrant Chiefs abused their British-backed power—seizing property, rigging local courts, and demanding bribes.\nThen came taxation. In 1928, Britain introduced direct poll taxes on men across the Southeast. By late 1929, amid falling palm oil prices and a global economic downturn, word spread that the colonial government was preparing to count and tax women as well.",
    "keyFigures": [
      "Front II · Rural Southeast"
    ],
    "historicalNote": "Direct male poll taxes introduced in 1928 collided with falling palm oil prices and the 1929 global downturn—making rumors of a direct tax on women an existential economic threat."
  },
  {
    "id": "act-4",
    "indexLabel": "Act IV",
    "shortTitle": "Aba Women's War",
    "title": "November 1929 — The Aba Women's War",
    "subtitle": "Ogu Umunwanyi: Discipline, Solidarity, and Imperial Fire",
    "eraLabel": "November – December 1929",
    "timeRangeLabel": "5:45 – 7:45",
    "startSec": 345,
    "endSec": 465,
    "plateSrc": "/src/assets/images/plate_05_aba_womens_war_1929_1797079620955.jpg",
    "plateNumber": "Plate V",
    "plateAlt": "Resolute procession of Igbo and Ibibio women wearing fern wreaths and carrying pestles wrapped in palm fronds during the November 1929 Women’s War",
    "plateCaption": "Fig. 5 — Women in fern wreaths carrying palm-wrapped pestles march toward a native court during Ogu Umunwanyi, November 1929.",
    "frontTag": "Front II · Rural Southeast",
    "pullQuote": "This was not a random riot; it was a coordinated, disciplined protest movement known in Igbo history as Ogu Umunwanyi—the Women’s War.",
    "pullQuoteAttribution": "Act IV · Oloko, Owerri & Calabar Provinces",
    "marginNote": {
      "label": "Accession Note 05",
      "title": "Ogu Umunwanyi",
      "year": "November – December 1929",
      "body": "Sparked in Oloko when widow Nwanyeruwa confronted Warrant Chief Okugo’s enumerator. Over 10,000 women marched on native courts; colonial troops killed more than 50 unarmed protesters at Utu Etim Ekpo, Abak, and Opobo."
    },
    "kenBurns": {
      "fromScale": 1.04,
      "toScale": 1.13,
      "fromX": -1.5,
      "toX": 1.5,
      "fromY": 0,
      "toY": -1
    },
    "displayText": "In November 1929, in the town of Oloko, a Warrant Chief named Okugo sent a census enumerator to count the livestock and household property of a widow named Nwanyeruwa.\nNwanyeruwa refused to be counted and confronted the enumerator. Within days, using traditional women's communication networks—known as \"sitting on a man,\" rhythmic chanting, and palm-frond summonses—tens of thousands of women mobilized across Owerri and Calabar provinces.\nThis was not a random riot; it was a coordinated, disciplined protest movement known in Igbo history as Ogu Umunwanyi—the Women's War. Wearing fern wreaths and carrying pestles wrapped in palm leaves, over ten thousand women marched on native courts, forced corrupt Warrant Chiefs to surrender their caps of office, and demanded an end to colonial taxation without representation.\nPanicked British colonial troops opened fire on unarmed protesters at Utu Etim Ekpo, Abak, and Opobo, killing more than fifty women and wounding dozens more.",
    "phoneticText": "In November 1929, in the town of Oh-lo-ko, a Warrant Chief named Okugo sent a census enumerator to count the livestock and household property of a widow named Nwa-nyer-oo-wah.\nNwa-nyer-oo-wah refused to be counted and confronted the enumerator. Within days, using traditional women's communication networks—known as \"sitting on a man,\" rhythmic chanting, and palm-frond summonses—tens of thousands of women mobilized across Owerri and Kal-ah-bar provinces.\nThis was not a random riot; it was a coordinated, disciplined protest movement known in Igbo history as Ogu Umunwanyi—the Women's War. Wearing fern wreaths and carrying pestles wrapped in palm leaves, over ten thousand women marched on native courts, forced corrupt Warrant Chiefs to surrender their caps of office, and demanded an end to colonial taxation without representation.\nPanicked British colonial troops opened fire on unarmed protesters at Utu Etim Ekpo, Abak, and Opobo, killing more than fifty women and wounding dozens more.",
    "keyFigures": [
      "Front II · Rural Southeast"
    ],
    "historicalNote": "Sparked in Oloko when widow Nwanyeruwa confronted Warrant Chief Okugo’s enumerator. Over 10,000 women marched on native courts; colonial troops killed more than 50 unarmed protesters at Utu Etim Ekpo, Abak, and Opobo."
  },
  {
    "id": "outro",
    "indexLabel": "Epilogue",
    "shortTitle": "Conclusion",
    "title": "Conclusion & Legacy: The Road to Independence",
    "subtitle": "1930 Commissions of Inquiry & The Next Generation",
    "eraLabel": "1930 & Beyond",
    "timeRangeLabel": "7:45 – 8:45",
    "startSec": 465,
    "endSec": 525,
    "plateSrc": "/src/assets/images/plate_06_legacy_commission_1930_1797079619862.jpg",
    "plateNumber": "Plate VI",
    "plateAlt": "Quiet 1930 archive desk with leather-bound commission inquiry volumes, rolled colonial map, and a fresh green palm frond",
    "plateCaption": "Fig. 6 — Bound inquiry reports, regional maps, and a palm frond symbolizing the 1930 abolition of the Warrant Chief system.",
    "frontTag": "Legacy",
    "pullQuote": "The British Empire suppressed the demonstrations with bullets, but politically, the women won.",
    "pullQuoteAttribution": "Episode 2 Conclusion · 7:45 – 8:45",
    "marginNote": {
      "label": "Accession Note 06",
      "title": "Political Victory & Episode 3",
      "year": "1930 & Beyond",
      "body": "Two Commissions of Inquiry led Britain to abolish the Warrant Chief system and drop taxes on women—setting the stage for Nnamdi Azikiwe, Obafemi Awolowo, and the Nigerian Youth Movement."
    },
    "kenBurns": {
      "fromScale": 1.03,
      "toScale": 1.12,
      "fromX": 0,
      "toX": 0,
      "fromY": 1,
      "toY": -1.5
    },
    "displayText": "The British Empire suppressed the demonstrations with bullets, but politically, the women won.\nTwo Commissions of Inquiry were forced to investigate the uprising. By 1930, Britain abolished the corrupt Warrant Chief system across the Southeast and dropped its plans to tax women. Together, the 1922 Clifford Constitution and the 1929 Women's War proved that colonial rule in Nigeria could never be absolute—setting the stage for a younger, more radical generation of nationalists in the 1930s and 1940s.\nIn Episode 3, we'll follow the rise of Nnamdi Azikiwe, Obafemi Awolowo, and the Nigerian Youth Movement as the demand shifts from colonial reform to full independence.",
    "phoneticText": "The British Empire suppressed the demonstrations with bullets, but politically, the women won.\nTwo Commissions of Inquiry were forced to investigate the uprising. By 1930, Britain abolished the corrupt Warrant Chief system across the Southeast and dropped its plans to tax women. Together, the 1922 Clifford Constitution and the 1929 Women's War proved that colonial rule in Nigeria could never be absolute—setting the stage for a younger, more radical generation of nationalists in the 1930s and 1940s.\nIn Episode 3, we'll follow the rise of Nahm-dee Ah-zee-kee-weh, aw-bah-feh-mee ah-woh-loh-woh, and the Nigerian Youth Movement as the demand shifts from colonial reform to full independence.",
    "keyFigures": [
      "Legacy"
    ],
    "historicalNote": "Two Commissions of Inquiry led Britain to abolish the Warrant Chief system and drop taxes on women—setting the stage for Nnamdi Azikiwe, Obafemi Awolowo, and the Nigerian Youth Movement."
  }
];

export const EPISODE_2_REGIONS: Episode2RegionNode[] = [
  {
    "id": "lagos",
    "name": "Lagos",
    "phonetic": "Lay-goss",
    "region": "Lagos Colony",
    "x": 138,
    "y": 378,
    "yearRange": "1914 – 1923",
    "role": "Press Capital & 3 Elected Seats",
    "summary": "Seat of colonial administration, home of the Lagos Weekly Record, Herbert Macaulay’s Kirsten Hall, and three of the four elected seats created by the 1922 Clifford Constitution—swept by the NNDP in 1923.",
    "actId": "act-1",
    "jumpSec": 84,
    "front": "urban"
  },
  {
    "id": "calabar",
    "name": "Calabar",
    "phonetic": "Kal-ah-bar",
    "region": "Southeastern Provinces",
    "x": 372,
    "y": 446,
    "yearRange": "1914 – 1929",
    "role": "1 Elected Seat & Women’s War Province",
    "summary": "Coastal center of Western-educated activism granted one elected Legislative Council seat in 1922, and later one of the two provinces mobilized across tens of thousands of women during the 1929 uprising.",
    "actId": "act-2",
    "jumpSec": 175,
    "front": "urban"
  },
  {
    "id": "oloko",
    "name": "Oloko",
    "phonetic": "Oh-lo-ko",
    "region": "Southeastern Provinces",
    "x": 324,
    "y": 410,
    "yearRange": "November 1929",
    "role": "Spark of Ogu Umunwanyi",
    "summary": "Town where Warrant Chief Okugo sent a census enumerator to count the livestock and household property of widow Nwanyeruwa. Her refusal ignited a disciplined regional movement within days.",
    "actId": "act-4",
    "jumpSec": 345,
    "front": "southeast"
  },
  {
    "id": "owerri",
    "name": "Owerri Province",
    "region": "Southeastern Provinces",
    "x": 294,
    "y": 400,
    "yearRange": "1928 – 1930",
    "role": "Heartland of Mobilization",
    "summary": "Across Owerri Province, village assemblies and women’s councils challenged corrupt Warrant Chiefs and the 1928 male poll tax—using palm-frond summonses and \"sitting on a man\" to march on native courts.",
    "actId": "act-3",
    "jumpSec": 274,
    "front": "southeast"
  },
  {
    "id": "opobo-abak-utu",
    "name": "Utu Etim Ekpo, Abak & Opobo",
    "region": "Southeastern Provinces",
    "x": 342,
    "y": 454,
    "yearRange": "December 1929",
    "role": "Sites of Imperial Suppression",
    "summary": "Towns where panicked British colonial troops opened fire on unarmed women protesters, killing more than fifty women and wounding dozens more—triggering two official Commissions of Inquiry.",
    "actId": "act-4",
    "jumpSec": 440,
    "front": "southeast"
  },
  {
    "id": "northern-province",
    "name": "Northern Province",
    "region": "Northern Province",
    "x": 320,
    "y": 170,
    "yearRange": "1914 – 1922",
    "role": "Excluded from Legislative Council",
    "summary": "Ruled indirectly through British officers and loyal Emirs after the 1914 Amalgamation, the entire Northern Province was excluded from the 1922 Clifford Legislative Council—deepening Nigeria’s political divide.",
    "actId": "act-2",
    "jumpSec": 205,
    "front": "excluded"
  }
];

export const EPISODE_2_FIGURES: Episode2Figure[] = [
  {
    "id": "macaulay",
    "name": "Herbert Macaulay",
    "phonetic": "Her-bert Mah-kaw-lay",
    "epithet": "The Wizard of Kirsten Hall · Father of Nigerian Nationalism",
    "category": "resistance",
    "eraNote": "1914–1923+",
    "location": "Lagos",
    "summary": "Civil engineer, journalist, and grandson of Bishop Samuel Ajayi Crowther. Championed the rights of traditional Lagos chiefs against British land takeovers and founded Nigeria’s first formal political party, the NNDP, in June 1923.",
    "keyAction": "Swept the three Lagos Legislative Council seats and proved Nigerians could organize modern electoral politics.",
    "actId": "act-1",
    "jumpSec": 118
  },
  {
    "id": "nwanyeruwa",
    "name": "Nwanyeruwa",
    "phonetic": "Nwa-nyer-oo-wah",
    "epithet": "Catalyst of Ogu Umunwanyi (The Women’s War)",
    "category": "resistance",
    "eraNote": "November 1929",
    "location": "Oloko, Owerri Province",
    "summary": "A widow in the town of Oloko who refused to allow Warrant Chief Okugo’s census enumerator to count her livestock and household property amid fears of colonial taxation on women.",
    "keyAction": "Confronted the enumerator and triggered women’s communication networks that mobilized tens of thousands across Owerri and Calabar provinces.",
    "actId": "act-4",
    "jumpSec": 345
  },
  {
    "id": "lugard",
    "name": "Sir Frederick Lugard",
    "phonetic": "Frederick Loo-gard",
    "epithet": "Architect of the 1914 Amalgamation",
    "category": "colonial",
    "eraNote": "January 1914",
    "location": "Colonial Administration",
    "summary": "British Governor who merged Northern and Southern Nigeria in January 1914 and instituted the non-binding Nigerian Council, assuming twenty million people could be governed solely through British officers, loyal Emirs, and Warrant Chiefs.",
    "keyAction": "Centralized fiscal and legal decisions exclusively under British officials without ordinary Nigerian representation.",
    "actId": "hook",
    "jumpSec": 0
  },
  {
    "id": "clifford",
    "name": "Sir Hugh Clifford",
    "phonetic": "Sir Hugh Clifford",
    "epithet": "Governor & Author of the 1922 Constitution",
    "category": "colonial",
    "eraNote": "1922",
    "location": "Lagos Legislative Council",
    "summary": "Succeeded Lugard and recognized that pressure from West African activists—including the National Congress of British West Africa—required a controlled constitutional safety valve.",
    "keyAction": "Introduced the first African elected legislative seats in British tropical Africa (3 Lagos, 1 Calabar) under a £100 male income threshold.",
    "actId": "act-2",
    "jumpSec": 150
  },
  {
    "id": "okugo",
    "name": "Warrant Chief Okugo",
    "phonetic": "Chief Okugo",
    "epithet": "British-Appointed Local Official in Oloko",
    "category": "colonial",
    "eraNote": "November 1929",
    "location": "Oloko, Southeast",
    "summary": "A colonial Warrant Chief operating outside traditional village assembly consensus. Dispatched a census enumerator to assess widow Nwanyeruwa’s household property in November 1929.",
    "keyAction": "His assessment order precipitated the mass mobilization that forced Britain to abolish the entire Warrant Chief system by 1930.",
    "actId": "act-4",
    "jumpSec": 345
  }
];

export const EPISODE_2_CLIFFORD_STATS: Episode2CliffordStat[] = [
  {
    "label": "Lagos Elected Seats",
    "value": "3",
    "detail": "Swept by Herbert Macaulay’s NNDP following its founding in June 1923."
  },
  {
    "label": "Calabar Elected Seat",
    "value": "1",
    "detail": "First elected African legislative representation in British tropical Africa."
  },
  {
    "label": "Annual Income Floor",
    "value": "£100",
    "detail": "Voting restricted strictly to adult men earning at least £100/year—a fortune at the time."
  },
  {
    "label": "Northern Province Seats",
    "value": "0",
    "detail": "Entire Northern Province excluded from the Legislative Council, deepening the 1914 divide."
  }
];

export const EPISODE_2_COMPARISON: Episode2ComparisonRow[] = [
  {
    "dimension": "Primary Geography",
    "frontOne": "Coastal urban centers — Lagos and Calabar",
    "frontTwo": "Rural Southeastern provinces — Oloko, Owerri, Calabar, Abak, Opobo"
  },
  {
    "dimension": "Lead Actors",
    "frontOne": "Western-educated lawyers, doctors, teachers, journalists & Herbert Macaulay",
    "frontTwo": "Tens of thousands of Igbo, Ibibio & neighboring women led by figures like Nwanyeruwa"
  },
  {
    "dimension": "Instruments of Action",
    "frontOne": "Independent printing presses (Lagos Weekly Record), petitions, NNDP electoral organizing",
    "frontTwo": "Village networks, \"sitting on a man,\" palm-frond summonses, fern wreaths & native court marches"
  },
  {
    "dimension": "Core Grievances",
    "frontOne": "Rubber-stamp council, colonial taxation, civil service racism & Lagos land seizures",
    "frontTwo": "Corrupt Warrant Chiefs, 1928 male poll tax, falling palm oil prices & threatened women’s tax"
  },
  {
    "dimension": "Historical Outcome",
    "frontOne": "1922 Clifford Constitution (4 elected seats) & birth of formal Nigerian party politics (1923)",
    "frontTwo": "Two Commissions of Inquiry, 1930 abolition of Warrant Chiefs & cancellation of women’s tax"
  }
];

export const EPISODE_2_PRONUNCIATIONS: Episode2Pronunciation[] = [
  {
    "term": "Ajayi",
    "defaultSpoken": "ah-jah-yee",
    "actLabel": "Act I"
  },
  {
    "term": "Obafemi",
    "defaultSpoken": "aw-bah-feh-mee",
    "actLabel": "Epilogue"
  },
  {
    "term": "Awolowo",
    "defaultSpoken": "ah-woh-loh-woh",
    "actLabel": "Epilogue"
  },
  {
    "term": "Nnamdi",
    "defaultSpoken": "Nahm-dee",
    "actLabel": "Epilogue"
  },
  {
    "term": "Azikiwe",
    "defaultSpoken": "Ah-zee-kee-weh",
    "actLabel": "Epilogue"
  },
  {
    "term": "Nwanyeruwa",
    "defaultSpoken": "Nwah-nyeh-roo-wah",
    "actLabel": "Act IV"
  },
  {
    "term": "Ogu Umunwanyi",
    "defaultSpoken": "Oh-goo Oo-moo-nwah-nyee",
    "actLabel": "Act IV"
  },
  {
    "term": "Oloko",
    "defaultSpoken": "Oh-loh-koh",
    "actLabel": "Act IV"
  },
  {
    "term": "Okugo",
    "defaultSpoken": "Oh-koo-goh",
    "actLabel": "Act IV"
  },
  {
    "term": "Owerri",
    "defaultSpoken": "Oh-weh-ree",
    "actLabel": "Act IV"
  },
  {
    "term": "Utu Etim Ekpo",
    "defaultSpoken": "Oo-too Eh-tim Ek-poh",
    "actLabel": "Act IV"
  },
  {
    "term": "Opobo",
    "defaultSpoken": "Oh-poh-boh",
    "actLabel": "Act IV"
  },
  {
    "term": "Abak",
    "defaultSpoken": "Ah-bahk",
    "actLabel": "Act IV"
  },
  {
    "term": "Lugard",
    "defaultSpoken": "Loo-gard",
    "actLabel": "Prologue"
  },
  {
    "term": "Lagos",
    "defaultSpoken": "Lay-goss",
    "actLabel": "Act I"
  },
  {
    "term": "Calabar",
    "defaultSpoken": "Cal-ah-bar",
    "actLabel": "Act I"
  },
  {
    "term": "Macaulay",
    "defaultSpoken": "Mah-kaw-lay",
    "actLabel": "Act I"
  },
  {
    "term": "Igbo",
    "defaultSpoken": "Ee-boh",
    "actLabel": "Act III"
  },
  {
    "term": "Ibibio",
    "defaultSpoken": "Ee-bee-bee-oh",
    "actLabel": "Act III"
  }
];
