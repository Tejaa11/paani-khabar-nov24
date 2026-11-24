// AI-assisted spelling variants. Bare Udhna is ambiguous in every script.
// Keep a station or gate qualifier on each Udhna alias for the parser.
export const ALIASES: Record<string, string[]> = {
  "Udhna Station": [
    "Udhna Station", "Udna station", "Udhana station", "Udhna Junction",
    "Udhna railway station", "Udhna relve steshan",
    "ઉધના સ્ટેશન", "ઉધના રેલવે સ્ટેશન", "उधना स्टेशन", "उधना रेलवे स्टेशन",
  ],
  "Udhna Darwaja": [
    "Udhna Darwaja", "Udhana darwaja", "Udna darwaza", "Udhna darvaja",
    "Udhna gate", "ઉધના દરવાજા", "ઉધના દરવાજો", "उधना दरवाजा", "उधना दरवाज़ा",
    "udna darwaja", "udhna darwaza",
  ],
  "Surat Railway Station": [
    "Surat Railway Station", "Surat station", "Surat junction", "Surat relve steshan",
    "સુરત રેલવે સ્ટેશન", "સુરત સ્ટેશન", "सूरत रेलवे स्टेशन", "सूरत स्टेशन", "surat stn",
  ],
  "Majura Gate": [
    "Majura Gate", "Majuragate", "Majoora gate", "Majura get",
    "મજૂરા ગેટ", "મજુરા ગેટ", "मजूरा गेट", "मजुरा गेट", "majura", "मजूरा", "મજુરા",
  ],
  "Athwa Gate": [
    "Athwa Gate", "Athwa Gate Circle", "Athwagate", "Athva gate", "Athawa gate",
    "અઠવા ગેટ", "અઠવા ગેટ સર્કલ", "अठवा गेट", "अथवा गेट", "athwa", "अठवा", "અઠવા",
  ],
  "Ring Road": [
    "Ring Road", "Ringroad", "Ring rod",
    "રીંગ રોડ", "રિંગ રોડ", "रिंग रोड", "रिंगरोड",
  ],
  "Varachha": [
    "Varachha", "Varacha", "Varaachha", "Warachha", "વરાછા", "वराछा", "varachha road",
    "वराछा रोड", "વરાછા રોડ",
  ],
  "Adajan": [
    "Adajan", "Adaajan", "Adajan gam", "અડાજણ", "અડાજણ ગામ", "अडाजण", "अडाजन",
    "adajan patia",
  ],
  "Katargam": [
    "Katargam", "Katar gaam", "Katargaam", "કતારગામ", "कतारगाम", "कतार गाम",
  ],
  "Piplod": [
    "Piplod", "Pipload", "Pipalod", "પીપલોદ", "પિપલોદ", "पीपलोद", "पिपलोद",
  ],
  "Sarthana": [
    "Sarthana", "Sarthaana", "Sarthana jakat naka", "સરથાણા", "સરથાણા જકાતનાકા",
    "सरथाणा", "सरथाना", "sarthana jakatnaka",
  ],
  "Sachin GIDC": [
    "Sachin GIDC", "Sachin G.I.D.C.", "GIDC Sachin", "Sachin jee aai dee see",
    "સચિન જીઆઈડીસી", "સચિન જી.આઈ.ડી.સી.", "सचिन जीआईडीसी", "सचिन जी आई डी सी", "sachin",
    "सचिन", "સચિન",
  ],
};

// The parser compares normalized transcript windows with this flat list.
export const ALIAS_LIST = Object.entries(ALIASES).flatMap(([name, spellings]) =>
  spellings.map((spelling) => ({
    alias: spelling.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim(),
    name,
  })),
);
