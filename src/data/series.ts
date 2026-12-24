export type EpisodeStatus = 'youtube' | 'interactive' | 'next' | 'planned';

export interface SeriesEpisode {
  id: 'ep-01' | 'ep-02' | 'ep-03' | 'ep-04' | 'ep-05';
  numberLabel: string;
  eraLabel: string;
  title: string;
  subtitle: string;
  status: EpisodeStatus;
  statusLabel: string;
  formatLabel: string;
  runtimeLabel: string;
  coverSrc: string;
  coverAlt: string;
  summary: string;
  defaultYoutubeUrl?: string;
  keyFigures: string[];
}

export interface SeriesMilestone {
  id: string;
  year: string;
  episodeId: SeriesEpisode['id'];
  episodeNumber: string;
  title: string;
  location: string;
  summary: string;
}

export interface RegionalNode {
  id: string;
  city: string;
  region: string;
  year: string;
  role: string;
  category: 'Press Network' | 'Youth Politics' | 'Labor & Strike';
  detail: string;
  actIndex: number;
  mapX: number; // Percentage on schematic archival map
  mapY: number;
}

export interface HistoricalFigureDossier {
  id: string;
  name: string;
  phonetic: string;
  yearsOrRole: string;
  institution: string;
  summary: string;
  actIndex: number;
}

export interface Episode3ChronologyRow {
  year: string;
  event: string;
  location: string;
  significance: string;
  actIndex: number;
}

export const SERIES_EPISODES: SeriesEpisode[] = [
  {
    id: 'ep-01',
    numberLabel: 'Episode 01',
    eraLabel: '1903 – 1914',
    title: 'Conquest, Indirect Rule & The 1914 Amalgamation',
    subtitle: 'From the 1903 fall of Kano and Sokoto to the budget crisis that forged Nigeria',
    status: 'youtube',
    statusLabel: 'Released on YouTube',
    formatLabel: 'YouTube Screening · Companion Monograph',
    runtimeLabel: '8:45',
    coverSrc: '/src/assets/images/ep01_road_amalgamation.jpg',
    coverAlt: 'Archival oil painting illustrating the 1903–1914 road to Nigerian amalgamation',
    summary:
      'Traces the conquest of the Sokoto Caliphate, Lord Lugard’s Indirect Rule framework, and the 1914 fiscal amalgamation of the Northern and Southern Protectorates.',
    defaultYoutubeUrl: 'https://www.youtube.com/watch?v=ZpoEnGKY1Xs',
    keyFigures: ['Sir Frederick Lugard', 'Sultan Muhammadu Attahiru I', 'Flora Shaw'],
  },
  {
    id: 'ep-02',
    numberLabel: 'Episode 02',
    eraLabel: '1914 – 1929',
    title: 'Early Resistance & The Aba Women’s War',
    subtitle: 'Printing presses in Lagos, the 1922 Clifford Constitution, and Ogu Umunwanyi',
    status: 'interactive',
    statusLabel: 'Interactive Monograph',
    formatLabel: 'Interactive Screening Room · 6 Archival Plates · Studio Voiceover',
    runtimeLabel: '9:00',
    coverSrc: '/src/assets/images/plate_05_aba_womens_war_1929_1797079620955.jpg',
    coverAlt: 'Archival oil painting depicting the 1929 Aba Women’s War (Ogu Umunwanyi)',
    summary:
      'Examines Herbert Macaulay’s NNDP, the limited 1922 Clifford Constitution elections, and the 1929 Aba Women’s War that forced the colonial government into an inquiry.',
    keyFigures: ['Herbert Macaulay', 'Nwanyeruwa', 'Sir Hugh Clifford'],
  },
  {
    id: 'ep-03',
    numberLabel: 'Episode 03',
    eraLabel: '1930 – 1945',
    title: 'Youth Movements & The Demand for Independence',
    subtitle: 'Nnamdi Azikiwe, Obafemi Awolowo, the NYM, and the 1945 General Strike',
    status: 'youtube',
    statusLabel: 'Released on YouTube',
    formatLabel: 'YouTube Screening · Interactive Companion · 6 Archival Plates',
    runtimeLabel: '8:50',
    coverSrc: '/src/assets/images/ep3_act2_west_african_pilot_1798124804237.jpg',
    coverAlt: 'Archival painting of the 1937 West African Pilot printing press in Lagos',
    summary:
      'Chronicles the Yaba Higher College protest, the 1938 Nigerian Youth Charter, the West African Pilot press network, WWII mobilization, the NCNC, and Michael Imoudu’s 1945 General Strike.',
    defaultYoutubeUrl: 'https://www.youtube.com/watch?v=PXcnBGeo-mU',
    keyFigures: [
      'Nnamdi Azikiwe',
      'Obafemi Awolowo',
      'Ernest Ikoli',
      'Samuel Akinsanya',
      'Michael Imoudu',
    ],
  },
  {
    id: 'ep-04',
    numberLabel: 'Episode 04',
    eraLabel: '1946 – 1953',
    title: 'Regional Politics & Constitutional Crossroads',
    subtitle: 'The Richards and Macpherson Constitutions and the rise of regional parties',
    status: 'next',
    statusLabel: 'Next Episode',
    formatLabel: 'In Preparation · Companion Outline',
    runtimeLabel: 'Est. 9:30',
    coverSrc: '/src/assets/images/ep04_constitutional_era.jpg',
    coverAlt: 'Archival oil painting representing Nigeria’s constitutional negotiations from 1946 to 1953',
    summary:
      'Explores how colonial governors responded to postwar nationalism with the Richards (1946) and Macpherson (1951) Constitutions as regional politics crystallized.',
    keyFigures: ['Sir Arthur Richards', 'Sir John Macpherson', 'Ahmadu Bello', 'Anthony Enahoro'],
  },
  {
    id: 'ep-05',
    numberLabel: 'Episode 05',
    eraLabel: '1954 – 1960',
    title: 'Midnight at Tafawa Balewa Square',
    subtitle: 'Federalism, the 1959 elections, coalition government, and October 1, 1960',
    status: 'planned',
    statusLabel: 'Planned Finale',
    formatLabel: 'Series Finale · Planned',
    runtimeLabel: 'Est. 10:00',
    coverSrc: '/src/assets/images/ep05_independence_1960.jpg',
    coverAlt: 'Archival oil painting celebrating Nigerian Independence at Tafawa Balewa Square in 1960',
    summary:
      'Follows the London constitutional conferences, regional self-government, the 1959 federal elections, and the lowering of the Union Jack on October 1, 1960.',
    keyFigures: ['Abubakar Tafawa Balewa', 'Nnamdi Azikiwe', 'Obafemi Awolowo', 'Ahmadu Bello'],
  },
];

export const SERIES_MILESTONES: SeriesMilestone[] = [
  {
    id: 'ms-1903',
    year: '1903',
    episodeId: 'ep-01',
    episodeNumber: 'Ep. 01',
    title: 'British Conquest of Kano & the Sokoto Caliphate',
    location: 'Kano, Sokoto & Burmi',
    summary: 'Lord Lugard’s West African Frontier Force captures Kano and Sokoto, establishing Indirect Rule across the North.',
  },
  {
    id: 'ms-1914',
    year: '1914',
    episodeId: 'ep-01',
    episodeNumber: 'Ep. 01',
    title: 'Amalgamation of Northern & Southern Protectorates',
    location: 'Lagos & Zungeru',
    summary: 'Lord Lugard merges the two administrations under a single colonial governor-general.',
  },
  {
    id: 'ms-1922',
    year: '1922',
    episodeId: 'ep-02',
    episodeNumber: 'Ep. 02',
    title: 'Clifford Constitution introduces limited elections',
    location: 'Lagos & Calabar',
    summary: 'Establishes four elected seats, inspiring Herbert Macaulay to launch the NNDP.',
  },
  {
    id: 'ms-1929',
    year: '1929',
    episodeId: 'ep-02',
    episodeNumber: 'Ep. 02',
    title: 'Ogu Umunwanyi (Aba Women’s War)',
    location: 'Oloko, Aba & Calabar',
    summary: 'Mass organized resistance by Eastern women against warrant chiefs and direct taxation.',
  },
  {
    id: 'ms-1934',
    year: '1934',
    episodeId: 'ep-03',
    episodeNumber: 'Ep. 03',
    title: 'Yaba Higher College opens; Lagos Youth Movement formed',
    location: 'Yaba, Lagos',
    summary: 'Young Nigerian intellectuals protest inferior colonial diplomas and organize politically.',
  },
  {
    id: 'ms-1937',
    year: '1937',
    episodeId: 'ep-03',
    episodeNumber: 'Ep. 03',
    title: 'Nnamdi Azikiwe launches the West African Pilot',
    location: 'Lagos & Provincial Network',
    summary: 'Mass-circulation journalism brings anti-colonial critique to workers and traders nationwide.',
  },
  {
    id: 'ms-1938',
    year: '1938',
    episodeId: 'ep-03',
    episodeNumber: 'Ep. 03',
    title: 'Nigerian Youth Movement adopts Youth Charter & wins elections',
    location: 'Lagos',
    summary: 'Ends 15 years of NNDP dominance with a platform demanding complete autonomy.',
  },
  {
    id: 'ms-1944',
    year: '1944',
    episodeId: 'ep-03',
    episodeNumber: 'Ep. 03',
    title: 'Herbert Macaulay & Nnamdi Azikiwe launch the NCNC',
    location: 'Lagos',
    summary: 'Unites cultural associations, trade guilds, and students into a nationwide coalition.',
  },
  {
    id: 'ms-1945',
    year: '1945',
    episodeId: 'ep-03',
    episodeNumber: 'Ep. 03',
    title: '37-Day General Strike led by Michael Imoudu',
    location: 'Nationwide Rail & Ports',
    summary: 'Over 40,000 workers halt trains, ports, and posts, forcing British wage concessions.',
  },
  {
    id: 'ms-1946',
    year: '1946',
    episodeId: 'ep-04',
    episodeNumber: 'Ep. 04',
    title: 'Richards Constitution introduces regional assemblies',
    location: 'North, West & East',
    summary: 'Colonial administration restructures Nigeria into three regional legislative councils.',
  },
  {
    id: 'ms-1960',
    year: '1960',
    episodeId: 'ep-05',
    episodeNumber: 'Ep. 05',
    title: 'Independence at Tafawa Balewa Square',
    location: 'Lagos',
    summary: 'Nigeria becomes a sovereign nation on October 1, 1960.',
  },
];

export const EPISODE_3_REGIONAL_NODES: RegionalNode[] = [
  {
    id: 'node-lagos',
    city: 'Lagos',
    region: 'Colony Coast',
    year: '1934 – 1945',
    role: 'Birthplace of NYM, West African Pilot, NCNC & Railway Strike HQ',
    category: 'Youth Politics',
    detail:
      'Site of Yaba Higher College (1934), the 1938 NYM electoral upset over the NNDP, the launch of the West African Pilot (1937), the founding of the NCNC (1944), and the central terminus of the 1945 General Strike.',
    actIndex: 1,
    mapX: 20,
    mapY: 75,
  },
  {
    id: 'node-ibadan',
    city: 'Ibadan',
    region: 'Western Provinces',
    year: '1938 – 1944',
    role: 'NYM Reorganization & Provincial Press Hub',
    category: 'Youth Politics',
    detail:
      'Obafemi Awolowo reorganized the Ibadan branch of the Nigerian Youth Movement here before departing for London to study law and publish Path to Nigerian Freedom, while Zik’s provincial chain expanded readership inland.',
    actIndex: 3,
    mapX: 25,
    mapY: 64,
  },
  {
    id: 'node-warri',
    city: 'Warri',
    region: 'Niger Delta',
    year: '1938 – 1945',
    role: 'Provincial Newspaper & River Port Link',
    category: 'Press Network',
    detail:
      'Connected into Azikiwe’s provincial press chain, bringing anti-colonial commentary directly to Delta port workers, teachers, and commercial clerks.',
    actIndex: 2,
    mapX: 39,
    mapY: 82,
  },
  {
    id: 'node-onitsha',
    city: 'Onitsha',
    region: 'Eastern Provinces',
    year: '1937 – 1945',
    role: 'Eastern Press & Commercial Bridgehead',
    category: 'Press Network',
    detail:
      'Key node in the West African Pilot’s regional newspaper network, linking Niger river market traders and eastern schools with debates in Lagos.',
    actIndex: 2,
    mapX: 48,
    mapY: 76,
  },
  {
    id: 'node-ph',
    city: 'Port Harcourt',
    region: 'Eastern Seaboard',
    year: '1938 – 1945',
    role: 'Eastern Railway Terminus & Wartime Port',
    category: 'Labor & Strike',
    detail:
      'Major shipping port for palm oil and coal during World War II and home to the Eastern Nigerian Guardian press; paralyzed alongside Lagos during the June 1945 General Strike.',
    actIndex: 4,
    mapX: 50,
    mapY: 88,
  },
  {
    id: 'node-kano',
    city: 'Kano',
    region: 'Northern Provinces',
    year: '1939 – 1945',
    role: 'Northern Rail Terminus & Daily Comet Distribution',
    category: 'Labor & Strike',
    detail:
      'Northern terminus of the Nigerian Railway and anchor of Zik’s Northern press network, demonstrating how print journalism and railway labor crossed regional boundaries for the first time.',
    actIndex: 2,
    mapX: 54,
    mapY: 22,
  },
];

export const EPISODE_3_FIGURES: HistoricalFigureDossier[] = [
  {
    id: 'fig-azikiwe',
    name: 'Nnamdi Azikiwe',
    phonetic: 'Naam-dee Ah-zee-kee-way',
    yearsOrRole: 'Journalist, Publisher & NCNC Co-Founder',
    institution: 'West African Pilot · NCNC',
    summary:
      'Educated at Lincoln and Howard Universities in the United States, "Zik" launched the West African Pilot in November 1937, built a nationwide provincial press chain, and co-founded the NCNC in 1944.',
    actIndex: 2,
  },
  {
    id: 'fig-imoudu',
    name: 'Michael Imoudu',
    phonetic: 'My-kuhl Ee-moh-doo',
    yearsOrRole: 'President, Railway Workers Union',
    institution: '1945 General Strike',
    summary:
      'Led over 40,000 railway, postal, and public works employees in the historic 37-day June 1945 General Strike, winning cost-of-living allowances and proving the power of organized Nigerian labor.',
    actIndex: 4,
  },
  {
    id: 'fig-awolowo',
    name: 'Obafemi Awolowo',
    phonetic: 'Oh-bah-feh-mee Ah-woh-loh-woh',
    yearsOrRole: 'NYM Organizer & Legal Scholar',
    institution: 'Ibadan NYM Branch · Path to Nigerian Freedom',
    summary:
      'Cut his political teeth reorganizing the Ibadan branch of the Nigerian Youth Movement before traveling to London to study law and articulate federalist constitutional proposals.',
    actIndex: 3,
  },
  {
    id: 'fig-ikoli',
    name: 'Ernest Ikoli',
    phonetic: 'Er-nest Ee-koh-lee',
    yearsOrRole: 'Pioneering Journalist & NYM Leader',
    institution: 'Nigerian Youth Movement · Daily Service',
    summary:
      'Co-founded the Lagos Youth Movement in 1934 to protest Yaba Higher College’s subordinate diplomas and helped guide the NYM to its landmark 1938 electoral triumph.',
    actIndex: 1,
  },
  {
    id: 'fig-akinsanya',
    name: 'Samuel Akinsanya',
    phonetic: 'Sam-you-el Ah-kin-sah-nyah',
    yearsOrRole: 'Nationalist Organizer & NYM Co-Founder',
    institution: 'Nigerian Youth Movement',
    summary:
      'Co-founded the NYM alongside Ikoli, J.C. Vaughan, and H.O. Davies; his contested 1941 Legislative Council nomination marked a major turning point in early party alignment.',
    actIndex: 1,
  },
  {
    id: 'fig-macaulay',
    name: 'Herbert Macaulay',
    phonetic: 'Her-bert Mah-kaw-lay',
    yearsOrRole: 'Elder Statesman & Coalition Builder',
    institution: 'NNDP · NCNC President',
    summary:
      'After dominating Lagos elections for fifteen years with the NNDP, Macaulay joined forces with Azikiwe and younger activists in August 1944 to launch the nationwide NCNC.',
    actIndex: 4,
  },
];

export const EPISODE_3_CHRONOLOGY: Episode3ChronologyRow[] = [
  {
    year: '1934',
    event: 'Yaba Higher College opens; Lagos Youth Movement founded',
    location: 'Lagos',
    significance: 'Education disparity sparks a new generation of nationalist leadership.',
    actIndex: 1,
  },
  {
    year: '1936',
    event: 'Renamed Nigerian Youth Movement (NYM)',
    location: 'Nationwide',
    significance: 'Signals political ambition stretching beyond coastal Lagos.',
    actIndex: 1,
  },
  {
    year: 'Nov 1937',
    event: 'West African Pilot launches in Lagos',
    location: 'Lagos → 5 Provincial Cities',
    significance: 'Plain-spoken mass journalism unites workers, teachers, and market traders.',
    actIndex: 2,
  },
  {
    year: '1938',
    event: 'NYM Youth Charter published & Legislative Council victory',
    location: 'Lagos',
    significance: 'Calls for complete autonomy and ends 15 years of NNDP electoral dominance.',
    actIndex: 1,
  },
  {
    year: '1939 – 1945',
    event: 'World War II mobilization & wartime inflation',
    location: 'Nigeria, East Africa & Burma',
    significance: '100,000+ Nigerian troops serve abroad while domestic prices soar.',
    actIndex: 3,
  },
  {
    year: '1941',
    event: 'NYM Legislative Council seat crisis',
    location: 'Lagos & Ibadan',
    significance: 'Fractures the NYM while training leaders like Obafemi Awolowo.',
    actIndex: 3,
  },
  {
    year: 'Aug 1944',
    event: 'Founding of the NCNC',
    location: 'Lagos',
    significance: 'Macaulay and Azikiwe unite cultural unions, guilds, and students.',
    actIndex: 4,
  },
  {
    year: 'Jun 1945',
    event: '37-Day General Strike led by Michael Imoudu',
    location: 'Railways, Ports & Posts',
    significance: '40,000+ workers halt the colonial economy and force British negotiations.',
    actIndex: 4,
  },
];

export const EPISODE_1_CHAPTERS = [
  { label: 'Prologue · One Stroke of a Pen in London', startSec: 0 },
  { label: 'Act I · The 1903 Conquest of Kano & Sokoto', startSec: 55 },
  { label: 'Act II · Lugard’s Indirect Rule Doctrine', startSec: 175 },
  { label: 'Act III · The North–South Fiscal Crisis', startSec: 310 },
  { label: 'Act IV · January 1, 1914 Amalgamation', startSec: 425 },
];

export function extractYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
      if (embedIdx >= 0 && parts[embedIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[embedIdx + 1])) {
        return parts[embedIdx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}
