import type { Landmark, Lang } from './types';

export interface LabeledLandmark extends Landmark {
    labels: Record<Lang, string>;
}

export const LANDMARKS: LabeledLandmark[] = [
    {
        name: 'Udhna Station',
        lat: 21.1702,
        lng: 72.8473,
        labels: { en: 'Udhna Station', hi: 'उधना स्टेशन', gu: 'ઉધના સ્ટેશન' },
    },
    {
        name: 'Udhna Darwaja',
        lat: 21.1846,
        lng: 72.8333,
        labels: { en: 'Udhna Darwaja', hi: 'उधना दरवाजा', gu: 'ઉધના દરવાજા' },
    },
    {
        name: 'Surat Railway Station',
        lat: 21.2049,
        lng: 72.8406,
        labels: { en: 'Surat Railway Station', hi: 'सूरत रेलवे स्टेशन', gu: 'સુરત રેલવે સ્ટેશન' },
    },
    {
        name: 'Majura Gate',
        lat: 21.1859,
        lng: 72.8195,
        labels: { en: 'Majura Gate', hi: 'मजूरा गेट', gu: 'મજુરા ગેટ' },
    },
    {
        name: 'Athwa Gate',
        lat: 21.1886,
        lng: 72.8099,
        labels: { en: 'Athwa Gate', hi: 'अठवा गेट', gu: 'અઠવા ગેટ' },
    },
    {
        name: 'Ring Road',
        lat: 21.1905,
        lng: 72.8365,
        labels: { en: 'Ring Road', hi: 'रिंग रोड', gu: 'રિંગ રોડ' },
    },
    {
        name: 'Varachha',
        lat: 21.2136,
        lng: 72.8634,
        labels: { en: 'Varachha', hi: 'वराछा', gu: 'વરાછા' },
    },
    {
        name: 'Adajan',
        lat: 21.1992,
        lng: 72.7933,
        labels: { en: 'Adajan', hi: 'अडाजण', gu: 'અડાજણ' },
    },
    {
        name: 'Katargam',
        lat: 21.2266,
        lng: 72.8312,
        labels: { en: 'Katargam', hi: 'कतारगाम', gu: 'કતારગામ' },
    },
    {
        name: 'Piplod',
        lat: 21.1591,
        lng: 72.7758,
        labels: { en: 'Piplod', hi: 'पिपलोद', gu: 'પીપલોદ' },
    },
    {
        name: 'Sarthana',
        lat: 21.2314,
        lng: 72.8981,
        labels: { en: 'Sarthana', hi: 'सरथाणा', gu: 'સરથાણા' },
    },
    {
        name: 'Sachin GIDC',
        lat: 21.0873,
        lng: 72.8659,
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
