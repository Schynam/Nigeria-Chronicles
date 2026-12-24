export interface Episode1Act {
  id: string;
  indexLabel: string;
  shortTitle: string;
  title: string;
  timeRangeLabel: string;
  startSec: number;
  endSec: number;
  visualNote: string;
  paragraphs: string[];
  marginNoteTitle: string;
  marginNoteBody: string;
}

export interface Episode1FiscalRow {
  dimension: string;
  south: string;
  north: string;
}

export interface Episode1Figure {
  id: string;
  name: string;
  role: string;
  eraNote: string;
  location: string;
  summary: string;
  jumpSec: number;
}

export const EPISODE_1_META = {
  seriesTitle: "Chronicles of Modern Nigeria",
  episodeNumber: "Episode 01",
  eraRange: "1903 – 1914",
  title: "Conquest, Indirect Rule & The 1914 Amalgamation",
  subtitle: "From the 1903 fall of Kano and Sokoto to the budget crisis that forged Nigeria",
  runtimeLabel: "8:45",
  defaultYoutubeUrl: "https://www.youtube.com/watch?v=ZpoEnGKY1Xs",
  coverSrc: "/src/assets/images/ep01_road_amalgamation.jpg",
  coverCaption: "Plate I · Lagos Marina and colonial maritime commerce, c. 1900–1914",
};

export const EPISODE_1_ACTS: Episode1Act[] = [
  {
    "id": "ep1-hook",
    "indexLabel": "Prologue",
    "shortTitle": "The Hook",
    "title": "One Stroke of a Pen in Lagos",
    "timeRangeLabel": "0:00 – 0:55",
    "startSec": 0,
    "endSec": 55,
    "visualNote": "Fast cuts between 1903 Kano city walls, a map of West Africa, and the January 1, 1914 ceremony in Lagos.",
    "paragraphs": [
      "In January 1914, a single stroke of a pen in Lagos merged over 250 distinct ethnic nations, kingdoms, and empires into one political territory. Yet just eleven years earlier, in 1903, the British Empire did not even control the vast northern savannahs of what would become Nigeria.",
      "How did Britain go from fighting fierce wars of conquest in 1903 to declaring a single, unified colony by 1914? The answer isn’t a story of nation-building. It is a story of military conquest, administrative shortcuts, and an imperial budget crisis."
    ],
    "marginNoteTitle": "Eleven Years: 1903 to 1914",
    "marginNoteBody": "Over 250 distinct nations, kingdoms, and decentralized societies were merged administratively within just eleven years of the Northern military campaigns."
  },
  {
    "id": "ep1-act-1",
    "indexLabel": "Act I",
    "shortTitle": "Fall of Kano & Sokoto",
    "title": "1903 — The Fall of Kano and Sokoto",
    "timeRangeLabel": "0:55 – 2:45",
    "startSec": 55,
    "endSec": 165,
    "visualNote": "Map of the Sokoto Caliphate; animated arrows showing British troop movements from Zaria to Kano and Sokoto.",
    "paragraphs": [
      "At the turn of the 20th century, the British presence was fragmented. Along the coast sat the Lagos Colony and the Southern Nigeria Protectorate. To the north, Britain had declared a protectorate on paper in 1900 after revoking the Royal Niger Company’s charter—but in reality, the north was ruled by the powerful Sokoto Caliphate.",
      "In early 1903, High Commissioner Sir Frederick Lugard moved to turn paper claims into military reality. Commanded by Colonel Thomas Morland, the West African Frontier Force marched on the walled city of Kano. On February 3, 1903, British artillery breached the city gates, overcoming local defenders despite the Emir being away in Sokoto.",
      "Six weeks later, on March 15, 1903, British forces reached Sokoto itself. Outgunned by Maxim machine guns and modern artillery, the Caliphate’s forces fell. Sultan Muhammadu Attahiru I refused to submit, leading thousands of followers eastward in a final resistance until he was killed at the Battle of Burmi in July 1903. With his death, the sovereignty of West Africa’s largest pre-colonial empire came to an end."
    ],
    "marginNoteTitle": "1903 Campaign Milestones",
    "marginNoteBody": "Feb 3, 1903: Kano walls breached · Mar 15, 1903: Fall of Sokoto · Jul 1903: Final resistance and death of Sultan Muhammadu Attahiru I at the Battle of Burmi."
  },
  {
    "id": "ep1-act-2",
    "indexLabel": "Act II",
    "shortTitle": "Indirect Rule",
    "title": "Indirect Rule — Governing on the Cheap",
    "timeRangeLabel": "2:45 – 4:30",
    "startSec": 165,
    "endSec": 270,
    "visualNote": "Split diagram showing British Resident Officers above Emirs/Warrant Chiefs; archival photos of Northern Emirs and Southern Warrant Chiefs.",
    "paragraphs": [
      "Conquering a territory the size of France and Britain combined was one thing; ruling it was another. Lugard had very few British officers and an even smaller budget. His solution became the blueprint for British colonialism across Africa: Indirect Rule.",
      "In the North, Lugard left the existing Islamic emirate structure, courts, and tax systems intact—provided the newly installed Emirs swore loyalty to the British Crown and answered to a British \"Resident\" officer.",
      "When Britain tried to export this same system to the South—especially after merging the Lagos Colony with the Southern Protectorate in 1906—it collided with very different societies. While Yorubaland had established monarchs whose authority was traditionally balanced by councils of chiefs, many communities in the Southeast were decentralized and democratic. Where Britain could not find a king to rule through, it invented them—appointing \"Warrant Chiefs\" who often lacked traditional legitimacy, sparking resentment that would later erupt into major anti-colonial protests."
    ],
    "marginNoteTitle": "Why Warrant Chiefs Failed",
    "marginNoteBody": "Exporting Northern Indirect Rule to decentralized Southeastern communities led Britain to invent Warrant Chiefs—laying the fuse for the 1929 Aba Women’s War covered in Episode 02."
  },
  {
    "id": "ep1-act-3",
    "indexLabel": "Act III",
    "shortTitle": "The Budget Deficit",
    "title": "The Budget Deficit That Forced a Merger",
    "timeRangeLabel": "4:30 – 6:15",
    "startSec": 270,
    "endSec": 375,
    "visualNote": "Animated bar chart comparing Southern customs surplus vs. Northern budget deficits.",
    "paragraphs": [
      "By 1912, Britain faced a glaring accounting problem.",
      "The Southern Nigeria Protectorate was booming financially. Driven by palm oil exports, coastal trade, and heavy customs duties on imports—especially liquor—the South ran consistent budget surpluses.",
      "Meanwhile, the landlocked Northern Protectorate was running persistent deficits. Administering its vast territory and building railways swallowed money, forcing the British Treasury in London to subsidize the North every year. Furthermore, the North and South were running competing railway networks that didn’t even connect properly.",
      "London wanted the colonies to pay for themselves. In 1912, the Colonial Office recalled Frederick Lugard from Hong Kong with one specific assignment: merge the two territories so the wealthy South could subsidize the deficit-ridden North."
    ],
    "marginNoteTitle": "The 1912 Accounting Imperative",
    "marginNoteBody": "Amalgamation was engineered to eliminate annual British Treasury subsidies to the landlocked North by pooling Southern coastal customs revenue and unifying railway lines."
  },
  {
    "id": "ep1-act-4",
    "indexLabel": "Act IV",
    "shortTitle": "1914 Amalgamation",
    "title": "January 1, 1914 — Amalgamation Without Integration",
    "timeRangeLabel": "6:15 – 7:45",
    "startSec": 375,
    "endSec": 465,
    "visualNote": "Archival photo of Tinubu Square/Lagos ceremony; map showing Northern and Southern Provinces remaining separate.",
    "paragraphs": [
      "On January 1, 1914, in a ceremony in Lagos, Lugard officially proclaimed the Colony and Protectorate of Nigeria—a name coined years earlier in 1897 by British journalist Flora Shaw, who had since become Lugard’s wife.",
      "Crucially, no Nigerian leaders were consulted. There were no referendums, no constitutional conventions, and no effort to blend the people. In fact, Lugard deliberately kept the Northern and Southern Provinces under separate administrative systems. Railways, customs, and the military were unified to move goods from the interior to the ports, while Christian missionaries and Western-style schools—which expanded rapidly in the South—were heavily restricted in the North to avoid upsetting the Emirs."
    ],
    "marginNoteTitle": "Unified Finances, Divided Systems",
    "marginNoteBody": "While customs, railways, and the military were unified to extract goods to coastal ports, administration, courts, and Western schooling remained strictly separated between North and South."
  },
  {
    "id": "ep1-outro",
    "indexLabel": "Epilogue",
    "shortTitle": "Conclusion & Outro",
    "title": "Fault Lines of a New Colony",
    "timeRangeLabel": "7:45 – 8:45",
    "startSec": 465,
    "endSec": 525,
    "visualNote": "Timeline graphic from 1903 -> 1906 -> 1914 -> 1922 Clifford Constitution.",
    "paragraphs": [
      "Between 1903 and 1914, Britain engineered a remarkable administrative feat for its empire: a self-financing colony stretching from the Atlantic coast to the edge of the Sahara.",
      "Yet by uniting the finances while keeping the political systems, education, and peoples divided, the 1914 amalgamation laid the exact structural fault lines that defined Nigerian nationalism for the next four decades. In our next episode, we’ll examine how educated elites in Lagos and Calabar pushed back—leading to the 1922 Clifford Constitution and the birth of Nigeria’s first political parties."
    ],
    "marginNoteTitle": "Next in the Series",
    "marginNoteBody": "Continues directly in Episode 02: Early Resistance & The Aba Women’s War (1914–1929), examining the Lagos press, the 1922 Clifford Constitution, and Ogu Umunwanyi."
  }
];

export const EPISODE_1_FISCAL_COMPARISON: Episode1FiscalRow[] = [
  {
    "dimension": "Geographic Access",
    "south": "Atlantic coastline with major ports including Lagos and Calabar.",
    "north": "Vast landlocked savannah provinces stretching toward the Sahara."
  },
  {
    "dimension": "Fiscal Position (c. 1912)",
    "south": "Consistent budget surpluses fueled by palm oil exports and import customs duties.",
    "north": "Persistent operating deficits requiring annual British Treasury subsidies from London."
  },
  {
    "dimension": "Governance Blueprint",
    "south": "1906 Colony & Protectorate merger; Yoruba monarchs & invented Southeastern Warrant Chiefs.",
    "north": "Indirect Rule through existing Islamic emirates, courts, and tax systems under British Residents."
  },
  {
    "dimension": "Education & Missions",
    "south": "Rapid expansion of missionary and Western-style schools producing urban professionals.",
    "north": "Christian missionaries and Western schools heavily restricted to preserve emirate alliances."
  }
];

export const EPISODE_1_FIGURES: Episode1Figure[] = [
  {
    "id": "lugard-ep1",
    "name": "Sir Frederick Lugard",
    "role": "High Commissioner & Governor-General",
    "eraNote": "1900 – 1914",
    "location": "Northern Protectorate & Lagos",
    "summary": "Architect of Indirect Rule in Northern Nigeria who led the 1903 conquest of Kano and Sokoto and was recalled from Hong Kong in 1912 to execute the January 1, 1914 Amalgamation.",
    "jumpSec": 55
  },
  {
    "id": "attahiru",
    "name": "Sultan Muhammadu Attahiru I",
    "role": "Last Sovereign Sultan of the Sokoto Caliphate",
    "eraNote": "d. July 1903",
    "location": "Sokoto & Burmi",
    "summary": "Refused British submission after the March 1903 fall of Sokoto, rallying thousands of followers eastward in final armed resistance until his death at the Battle of Burmi.",
    "jumpSec": 115
  },
  {
    "id": "morland",
    "name": "Colonel Thomas Morland",
    "role": "Commander, West African Frontier Force",
    "eraNote": "1903 Campaign",
    "location": "Zaria, Kano & Sokoto",
    "summary": "Commanded the WAFF column whose modern artillery and Maxim machine guns breached Kano’s city walls on February 3, 1903 and overcame Sokoto’s defenders six weeks later.",
    "jumpSec": 85
  },
  {
    "id": "flora-shaw",
    "name": "Flora Shaw (Lady Lugard)",
    "role": "British Journalist & Colonial Writer",
    "eraNote": "Coined \"Nigeria\" in 1897",
    "location": "London & Lagos",
    "summary": "Suggested the name \"Nigeria\" in an 1897 essay for The Times; later married Frederick Lugard prior to his formal proclamation of the Colony and Protectorate in 1914.",
    "jumpSec": 375
  }
];
