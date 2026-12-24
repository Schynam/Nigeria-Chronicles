export interface EpisodeAct {
  id: string;
  indexLabel: string;
  shortTitle: string;
  title: string;
  eraLabel: string;
  startSec: number;
  endSec: number;
  plateSrc: string;
  plateAlt: string;
  plateCaption: string;
  kenBurns: {
    fromScale: number;
    toScale: number;
    fromX: number;
    toX: number;
    fromY: number;
    toY: number;
  };
  displayText: string;
  phoneticText: string;
  keyFigures: string[];
  historicalNote: string;
}

export interface PronunciationEntry {
  id: string;
  displayTerm: string;
  phoneticSpelling: string;
  context: string;
}

export type NarrationPace = 'slow' | 'measured' | 'standard';

export interface NarrationPacePreset {
  id: NarrationPace;
  label: string;
  description: string;
  stylePrefix: string;
  leadInSec: number;
  betweenActSec: number;
  tailSec: number;
}

export const NARRATION_PACE_PRESETS: Record<NarrationPace, NarrationPacePreset> = {
  slow: {
    id: 'slow',
    label: 'Documentary Slow',
    description: 'Unhurried museum cadence with generous pauses at sentences and between acts',
    stylePrefix:
      'Speak slowly and deliberately in a calm, unhurried historical documentary cadence. Pause noticeably after every comma, dash, sentence, and paragraph break.',
    leadInSec: 0.85,
    betweenActSec: 2.2,
    tailSec: 2.4,
  },
  measured: {
    id: 'measured',
    label: 'Measured',
    description: 'Steady broadcast documentary pace with clear breathing room between acts',
    stylePrefix:
      'Speak at a calm, measured, unhurried documentary pace with clear articulation and natural pauses between sentences and paragraphs.',
    leadInSec: 0.65,
    betweenActSec: 1.6,
    tailSec: 1.8,
  },
  standard: {
    id: 'standard',
    label: 'Standard',
    description: 'Natural conversational narrator speed with shorter act transitions',
    stylePrefix:
      'Speak in a clear, authoritative documentary voice with steady pacing and crisp diction.',
    leadInSec: 0.45,
    betweenActSec: 1.1,
    tailSec: 1.4,
  },
};

export const EPISODE_3_META = {
  seriesTitle: 'Nigeria: The Road to Independence',
  episodeNumber: 'Episode 03',
  eraRange: '1930 – 1945',
  title: 'Youth Movements & The Demand for Independence',
  subtitle:
    'How students, journalists, and railway workers turned scattered colonial protests into a unified nationwide demand for self-rule.',
  totalDurationSec: 530, // 8:50
  defaultVoice: 'Charon' as const,
  defaultPace: 'slow' as NarrationPace,
  defaultDirection:
    'Warm authoritative historical documentary narrator with deep gravitas, clear enunciation, and lingering pauses at key moments',
  nextEpisodeTeaser:
    'Episode 04 · The Richards & Macpherson Constitutions (1946–1953)',
};

export const EPISODE_3_PRONUNCIATIONS: PronunciationEntry[] = [
  {
    id: 'p-lagos',
    displayTerm: 'Lagos',
    phoneticSpelling: 'Lay-goss',
    context: 'Colonial capital and center of early electoral politics',
  },
  {
    id: 'p-macaulay',
    displayTerm: 'Herbert Macaulay',
    phoneticSpelling: 'Her-bert Mah-kaw-lay',
    context: 'Founder of the NNDP and co-founder of the NCNC',
  },
  {
    id: 'p-ikoli',
    displayTerm: 'Ernest Ikoli',
    phoneticSpelling: 'Er-nest Ee-koh-lee',
    context: 'Journalist and co-founder of the Nigerian Youth Movement',
  },
  {
    id: 'p-akinsanya',
    displayTerm: 'Samuel Akinsanya',
    phoneticSpelling: 'Sam-you-el Ah-kin-sah-nyah',
    context: 'NYM co-founder and nationalist organizer',
  },
  {
    id: 'p-azikiwe',
    displayTerm: 'Nnamdi Azikiwe',
    phoneticSpelling: 'Naam-dee Ah-zee-kee-way',
    context: 'Publisher of the West African Pilot and NCNC co-founder',
  },
  {
    id: 'p-awolowo',
    displayTerm: 'Obafemi Awolowo',
    phoneticSpelling: 'Oh-bah-feh-mee Ah-woh-loh-woh',
    context: 'Reorganizer of the Ibadan NYM branch and author of Path to Nigerian Freedom',
  },
  {
    id: 'p-imoudu',
    displayTerm: 'Michael Imoudu',
    phoneticSpelling: 'My-kuhl Ee-moh-doo',
    context: 'Railway Workers Union president who led the 1945 General Strike',
  },
];

export const EPISODE_3_ACTS: EpisodeAct[] = [
  {
    id: 'ep3-hook',
    indexLabel: 'Prologue',
    shortTitle: 'The Hook',
    title: 'Crossroads of Resistance',
    eraLabel: 'Early 1930s',
    startSec: 0,
    endSec: 55,
    plateSrc: '/src/assets/images/ep3_hook_lagos_1930s_1798124800608.jpg',
    plateAlt: 'Archival painting of 1930s Lagos Marina waterfront at golden dusk',
    plateCaption: 'Plate I — Lagos Marina waterfront and harbor streets in the early 1930s.',
    kenBurns: { fromScale: 1.03, toScale: 1.12, fromX: -1.5, toX: 1.5, fromY: 0, toY: -1 },
    displayText: `By the early 1930s, resistance to British rule in Nigeria stood at a crossroads. In Lagos, Herbert Macaulay’s Nigerian National Democratic Party dominated local elections—but its focus rarely stretched beyond the coastal elite. Meanwhile, across the rest of the country, millions of Nigerians lived under colonial officials who still believed British rule would last for centuries.
Then, between 1934 and 1945, everything changed. A younger, fiercely ambitious generation of students, journalists, and labor organizers stepped onto the stage. Armed with fiery newspapers, nationwide youth movements, and a historic general strike that paralyzed the colonial economy, they turned a scattered struggle into a unified demand for Nigerian self-rule.`,
    phoneticText: `By the early 1930s, resistance to British rule in Nigeria stood at a crossroads. In Lay-goss, Her-bert Mah-kaw-lay’s Nigerian National Democratic Party dominated local elections—but its focus rarely stretched beyond the coastal elite. Meanwhile, across the rest of the country, millions of Nigerians lived under colonial officials who still believed British rule would last for centuries.
Then, between 1934 and 1945, everything changed. A younger, fiercely ambitious generation of students, journalists, and labor organizers stepped onto the stage. Armed with fiery newspapers, nationwide youth movements, and a historic general strike that paralyzed the colonial economy, they turned a scattered struggle into a unified demand for Nigerian self-rule.`,
    keyFigures: ['Herbert Macaulay', 'NNDP'],
    historicalNote:
      'Between 1923 and 1938, electoral politics remained largely restricted to Lagos and Calabar under the Clifford Constitution, creating an opening for a truly nationwide youth coalition.',
  },
  {
    id: 'ep3-act1',
    indexLabel: 'Act I',
    shortTitle: 'Nigerian Youth Movement',
    title: 'The Nigerian Youth Movement (1934–1938)',
    eraLabel: '1934 – 1938',
    startSec: 55,
    endSec: 155,
    plateSrc: '/src/assets/images/ep3_act1_yaba_nym_1798124802285.jpg',
    plateAlt: 'Archival painting of young Nigerian intellectuals drafting the 1938 Youth Charter',
    plateCaption: 'Plate II — Young Nigerian intellectuals drafting the Youth Charter in Lagos.',
    kenBurns: { fromScale: 1.04, toScale: 1.13, fromX: 1.5, toX: -1.5, fromY: 0.5, toY: -1 },
    displayText: `The spark began in 1934 over education. When the colonial government opened Yaba Higher College, Nigerians discovered that its diplomas were deliberately ranked lower than British university degrees—locking African graduates into junior jobs with lower pay.
Outraged, a group of young intellectuals in Lagos—led by Ernest Ikoli, Samuel Akinsanya, J.C. Vaughan, and H.O. Davies—formed the Lagos Youth Movement. By 1936, they renamed it the Nigerian Youth Movement, or NYM, signaling that their vision extended far beyond a single city.
In 1938, the NYM published its landmark Youth Charter, calling for complete autonomy within the British Empire and equal economic opportunities for all Nigerians. That same year, the NYM shocked the political establishment by defeating Macaulay’s party in the Lagos Legislative Council elections—ending fifteen years of NNDP dominance.`,
    phoneticText: `The spark began in 1934 over education. When the colonial government opened Yaba Higher College, Nigerians discovered that its diplomas were deliberately ranked lower than British university degrees—locking African graduates into junior jobs with lower pay.
Outraged, a group of young intellectuals in Lay-goss—led by Er-nest Ee-koh-lee, Sam-you-el Ah-kin-sah-nyah, J.C. Vaughan, and H.O. Davies—formed the Lay-goss Youth Movement. By 1936, they renamed it the Nigerian Youth Movement, or N-Y-M, signaling that their vision extended far beyond a single city.
In 1938, the N-Y-M published its landmark Youth Charter, calling for complete autonomy within the British Empire and equal economic opportunities for all Nigerians. That same year, the N-Y-M shocked the political establishment by defeating Mah-kaw-lay’s party in the Lay-goss Legislative Council elections—ending fifteen years of N-N-D-P dominance.`,
    keyFigures: ['Ernest Ikoli', 'Samuel Akinsanya', 'J.C. Vaughan', 'H.O. Davies'],
    historicalNote:
      'The 1938 Nigerian Youth Charter was the first political blueprint to unite educated professionals across regional lines around national self-determination and civil-service parity.',
  },
  {
    id: 'ep3-act2',
    indexLabel: 'Act II',
    shortTitle: 'Azikiwe & The Pilot',
    title: 'The Return of Nnamdi Azikiwe & The West African Pilot',
    eraLabel: '1937 – 1939',
    startSec: 155,
    endSec: 265,
    plateSrc: '/src/assets/images/ep3_act2_west_african_pilot_1798124804237.jpg',
    plateAlt: 'Archival painting of the 1937 West African Pilot flatbed printing press in Lagos',
    plateCaption: 'Plate III — Late-night printing press room of the West African Pilot, Lagos, 1937.',
    kenBurns: { fromScale: 1.03, toScale: 1.13, fromX: -2, toX: 1, fromY: 1, toY: -0.5 },
    displayText: `Just as the Nigerian Youth Movement was gaining momentum, a charismatic young journalist returned from the United States and the Gold Coast to electrify the country. His name was Nnamdi Azikiwe—soon known across West Africa simply as "Zik."
Educated at Lincoln and Howard Universities in America, Azikiwe launched the West African Pilot in Lagos in November 1937, under the bold motto: "Show the light and the people will find the way."
Unlike older, cautious colonial newspapers, the Pilot spoke directly to everyday workers, teachers, and market traders in plain, fearless language. It exposed racial discrimination, attacked colonial monopolies, and built a chain of provincial newspapers across Onitsha, Port Harcourt, Warri, Ibadan, and Kano—connecting readers across regional lines for the very first time.`,
    phoneticText: `Just as the Nigerian Youth Movement was gaining momentum, a charismatic young journalist returned from the United States and the Gold Coast to electrify the country. His name was Naam-dee Ah-zee-kee-way—soon known across West Africa simply as "Zik."
Educated at Lincoln and Howard Universities in America, Ah-zee-kee-way launched the West African Pilot in Lay-goss in November 1937, under the bold motto: "Show the light and the people will find the way."
Unlike older, cautious colonial newspapers, the Pilot spoke directly to everyday workers, teachers, and market traders in plain, fearless language. It exposed racial discrimination, attacked colonial monopolies, and built a chain of provincial newspapers across Onitsha, Port Harcourt, Warri, Ibadan, and Kano—connecting readers across regional lines for the very first time.`,
    keyFigures: ['Nnamdi Azikiwe', 'West African Pilot'],
    historicalNote:
      'By pioneering mass-circulation journalism and establishing provincial dailies from Port Harcourt to Kano, Zik’s Press transformed political debate into a daily nationwide conversation.',
  },
  {
    id: 'ep3-act3',
    indexLabel: 'Act III',
    shortTitle: 'WWII & Divisions',
    title: 'World War II & Internal Divisions',
    eraLabel: '1939 – 1944',
    startSec: 265,
    endSec: 375,
    plateSrc: '/src/assets/images/ep3_act3_ww2_homefront_1798124803465.jpg',
    plateAlt: 'Archival painting of West African soldiers and wartime port shipments of cocoa and tin',
    plateCaption: 'Plate IV — Nigerian troops embarking alongside wartime exports of cocoa and tin.',
    kenBurns: { fromScale: 1.03, toScale: 1.12, fromX: 1.5, toX: -1.5, fromY: -0.5, toY: 0.5 },
    displayText: `When World War II broke out in 1939, over one hundred thousand Nigerians served in the British armed forces, fighting in East Africa and Burma, while farmers and miners at home produced vital palm oil, tin, and cocoa for the Allied war effort.
Returning soldiers and workers expected political freedom in return. Instead, wartime inflation drove food prices sky-high while wages stayed frozen.
At the very moment unity was needed most, internal rivalries fractured the Nigerian Youth Movement in 1941 over a vacant Legislative Council seat—pitting supporters of Ernest Ikoli against Samuel Akinsanya and Nnamdi Azikiwe. Though the NYM weakened, it served as the training ground for future giants, including Obafemi Awolowo, who reorganized its Ibadan branch before traveling to London to study law and publish Path to Nigerian Freedom.`,
    phoneticText: `When World War II broke out in 1939, over one hundred thousand Nigerians served in the British armed forces, fighting in East Africa and Burma, while farmers and miners at home produced vital palm oil, tin, and cocoa for the Allied war effort.
Returning soldiers and workers expected political freedom in return. Instead, wartime inflation drove food prices sky-high while wages stayed frozen.
At the very moment unity was needed most, internal rivalries fractured the Nigerian Youth Movement in 1941 over a vacant Legislative Council seat—pitting supporters of Er-nest Ee-koh-lee against Sam-you-el Ah-kin-sah-nyah and Naam-dee Ah-zee-kee-way. Though the N-Y-M weakened, it served as the training ground for future giants, including Oh-bah-feh-mee Ah-woh-loh-woh, who reorganized its Ibadan branch before traveling to London to study law and publish Path to Nigerian Freedom.`,
    keyFigures: ['Obafemi Awolowo', 'Ernest Ikoli', 'Samuel Akinsanya', 'Nnamdi Azikiwe'],
    historicalNote:
      'Wartime service abroad shattered imperial myths of European invulnerability, while severe domestic price inflation radicalized urban clerks, artisans, and railway employees.',
  },
  {
    id: 'ep3-act4',
    indexLabel: 'Act IV',
    shortTitle: 'NCNC & 1945 Strike',
    title: 'The NCNC & The 1945 General Strike',
    eraLabel: '1944 – 1945',
    startSec: 375,
    endSec: 475,
    plateSrc: '/src/assets/images/ep3_act4_1945_general_strike_1798124805965.jpg',
    plateAlt: 'Archival painting of idle steam locomotives and railway union strikers in 1945 Nigeria',
    plateCaption: 'Plate V — Idle locomotives and organized railway workers during the 1945 General Strike.',
    // Start zoomed slightly past the subtle outer gallery frame edge
    kenBurns: { fromScale: 1.12, toScale: 1.2, fromX: -1.5, toX: 1.5, fromY: 0, toY: -1 },
    displayText: `Out of the push for a broader coalition came a historic alliance. In August 1944, student leaders and unionists brought together the elder statesman Herbert Macaulay and the fiery journalist Nnamdi Azikiwe to launch the National Council of Nigeria and the Cameroons—the NCNC—uniting dozens of cultural unions, trade guilds, and political groups under one umbrella.
Ten months later, in June 1945, Nigeria’s working class proved just how powerful organized resistance had become. Led by railway union president Michael Imoudu, over forty thousand railway, postal, and public works employees walked off the job in the 1945 General Strike.
For thirty-seven days, trains stopped running, ports ground to a halt, and colonial communications froze. Backed relentlessly by Azikiwe’s newspapers, the workers forced the British government to negotiate and grant cost-of-living allowances—shattering the myth of colonial invincibility.`,
    phoneticText: `Out of the push for a broader coalition came a historic alliance. In August 1944, student leaders and unionists brought together the elder statesman Her-bert Mah-kaw-lay and the fiery journalist Naam-dee Ah-zee-kee-way to launch the National Council of Nigeria and the Cameroons—the N-C-N-C—uniting dozens of cultural unions, trade guilds, and political groups under one umbrella.
Ten months later, in June 1945, Nigeria’s working class proved just how powerful organized resistance had become. Led by railway union president My-kuhl Ee-moh-doo, over forty thousand railway, postal, and public works employees walked off the job in the 1945 General Strike.
For thirty-seven days, trains stopped running, ports ground to a halt, and colonial communications froze. Backed relentlessly by Ah-zee-kee-way’s newspapers, the workers forced the British government to negotiate and grant cost-of-living allowances—shattering the myth of colonial invincibility.`,
    keyFigures: ['Michael Imoudu', 'Herbert Macaulay', 'Nnamdi Azikiwe', 'NCNC'],
    historicalNote:
      'Known widely as Labour Leader No. 1, Michael Imoudu mobilized railway, postal, and technical workers across the country, proving that organized labor could bring the colonial economy to a halt.',
  },
  {
    id: 'ep3-outro',
    indexLabel: 'Outro',
    shortTitle: 'Conclusion & Outro',
    title: 'A Unified Demand for Self-Rule',
    eraLabel: '1945 & Beyond',
    startSec: 475,
    endSec: 530,
    plateSrc: '/src/assets/images/ep3_outro_self_rule_horizon_1798124807489.jpg',
    plateAlt: 'Archival painting of a sunlit 1945 Nigerian civic square at dawn with citizens holding newspapers',
    plateCaption: 'Plate VI — Dawn over a Nigerian civic square at the close of 1945.',
    kenBurns: { fromScale: 1.03, toScale: 1.12, fromX: 0, toX: 0, fromY: 1, toY: -1.5 },
    displayText: `Between 1930 and 1945, the Nigerian independence movement found its voice, its press, and its muscle. The Nigerian Youth Movement, the West African Pilot, the NCNC, and the 1945 General Strike proved that ordinary workers and educated nationalists could bring the colonial machine to a standstill.
Britain realized it could no longer govern Nigeria without major constitutional concessions. In Episode 4, we’ll examine how colonial governors tried to contain this rising tide through the Richards and Macpherson Constitutions—and how regional politics began taking shape between 1946 and 1953.`,
    phoneticText: `Between 1930 and 1945, the Nigerian independence movement found its voice, its press, and its muscle. The Nigerian Youth Movement, the West African Pilot, the N-C-N-C, and the 1945 General Strike proved that ordinary workers and educated nationalists could bring the colonial machine to a standstill.
Britain realized it could no longer govern Nigeria without major constitutional concessions. In Episode 4, we’ll examine how colonial governors tried to contain this rising tide through the Richards and Macpherson Constitutions—and how regional politics began taking shape between 1946 and 1953.`,
    keyFigures: ['Richards Constitution', 'Macpherson Constitution'],
    historicalNote:
      'With mass press circulation and nationwide trade unions established by 1945, the debate shifted permanently from whether Nigeria would govern itself to how and when.',
  },
];
