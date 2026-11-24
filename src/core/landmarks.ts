import type { Landmark, Lang } from './types';

export interface LabeledLandmark extends Landmark {
    labels: Record<Lang, string>;
}

// Coordinates from © OpenStreetMap contributors (https://www.openstreetmap.org/copyright).
export const LANDMARKS: LabeledLandmark[] = [
    // Udhna Junction railway station. https://www.openstreetmap.org/node/4730516847
    {
        name: 'Udhna Station',
        lat: 21.1704267,
        lng: 72.8509905,
        labels: { en: 'Udhna Station', hi: 'उधना स्टेशन', gu: 'ઉધના સ્ટેશન' },
    },
    // Udhna Main Road at the Darwaja junction. https://www.openstreetmap.org/node/5334039317
    {
        name: 'Udhna Darwaja',
        lat: 21.1836771,
        lng: 72.8308378,
        labels: { en: 'Udhna Darwaja', hi: 'उधना दरवाजा', gu: 'ઉધના દરવાજા' },
    },
    // Surat mainline station (ST). https://www.openstreetmap.org/node/414782961
    {
        name: 'Surat Railway Station',
        lat: 21.2050293,
        lng: 72.8407427,
        labels: { en: 'Surat Railway Station', hi: 'सूरत रेलवे स्टेशन', gu: 'સુરત રેલવે સ્ટેશન' },
    },
    // Surface junction beneath Majura Gate Flyover. https://www.openstreetmap.org/node/391278841
    {
        name: 'Majura Gate',
        lat: 21.1808523,
        lng: 72.8184301,
        labels: { en: 'Majura Gate', hi: 'मजूरा गेट', gu: 'મજુરા ગેટ' },
    },
    // Centre of Athwa Gate Circle. https://www.openstreetmap.org/way/34113410
    {
        name: 'Athwa Gate',
        lat: 21.1857316,
        lng: 72.8107597,
        labels: { en: 'Athwa Gate', hi: 'अठवा गेट', gu: 'અઠવા ગેટ' },
    },
    // Sahara Darwaja junction on Ring Road. https://www.openstreetmap.org/node/2629377328
    {
        name: 'Ring Road',
        lat: 21.1945721,
        lng: 72.8437904,
        labels: { en: 'Ring Road', hi: 'रिंग रोड', gu: 'રિંગ રોડ' },
    },
    // Mini Bazar on the Varachha Road corridor. https://www.openstreetmap.org/node/6181546635
    {
        name: 'Varachha',
        lat: 21.2103907,
        lng: 72.8512421,
        labels: { en: 'Varachha', hi: 'वराछा', gu: 'વરાછા' },
    },
    // Adajan Gam, near LP Savani Road. https://www.openstreetmap.org/node/7944681327
    {
        name: 'Adajan',
        lat: 21.1901059,
        lng: 72.7890318,
        labels: { en: 'Adajan', hi: 'अडाजण', gu: 'અડાજણ' },
    },
    // Naginawadi Road near Katargam Lake. https://www.openstreetmap.org/node/8867153428
    {
        name: 'Katargam',
        lat: 21.2230254,
        lng: 72.837555,
        labels: { en: 'Katargam', hi: 'कतारगाम', gu: 'કતારગામ' },
    },
    // Piplod Main Road at Piplod Bypass Street. https://www.openstreetmap.org/node/3170063544
    {
        name: 'Piplod',
        lat: 21.1571599,
        lng: 72.7785435,
        labels: { en: 'Piplod', hi: 'पिपलोद', gu: 'પીપલોદ' },
    },
    // Sarthana Jakatnaka. https://www.openstreetmap.org/node/6179391942
    {
        name: 'Sarthana',
        lat: 21.2301328,
        lng: 72.9008193,
        labels: { en: 'Sarthana', hi: 'सरथाणा', gu: 'સરથાણા' },
    },
    // Road No. 2 junction at the GIDC estate. https://www.openstreetmap.org/node/1523431602
    {
        name: 'Sachin GIDC',
        lat: 21.0982065,
        lng: 72.8632033,
        labels: { en: 'Sachin GIDC', hi: 'सचिन जीआईडीसी', gu: 'સચિન જીઆઈડીસી' },
    },
];

const BY_NAME = new Map<string, LabeledLandmark>(
    LANDMARKS.map((lm) => [lm.name.toLowerCase(), lm]),
);

export function getLandmark(name: string): LabeledLandmark | undefined {
    return BY_NAME.get(name.trim().toLowerCase());
}

export function labelOf(name: string, lang: Lang): string {
    return getLandmark(name)?.labels[lang] ?? name;
}
