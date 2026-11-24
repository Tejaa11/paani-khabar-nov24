import { ALIAS_LIST } from './aliases';
import type { Depth, Hazard, Intent, Lang, Parsed } from './types';

export const LANDMARK_MIN_CONFIDENCE = 0.6;
export const AMBIGUITY_MARGIN = 0.1;
const MIN_WINDOW_SCORE = 0.35;
const MIN_WINDOW_CHARS = 4;

/* ------------------------------------------------------------------ */
/* Normalisation                                                       */
/* ------------------------------------------------------------------ */

export function normalize(text: string): string {
    return (text ?? '')
        .toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

/* ------------------------------------------------------------------ */
/* Levenshtein / similarity                                            */
/* ------------------------------------------------------------------ */

export function levenshtein(a: string, b: string): number {
    const s = Array.from(a ?? '');
    const t = Array.from(b ?? '');
    if (s.length === 0) return t.length;
    if (t.length === 0) return s.length;

    let prev: number[] = new Array(t.length + 1);
    let cur: number[] = new Array(t.length + 1);
    for (let j = 0; j <= t.length; j++) prev[j] = j;

    for (let i = 1; i <= s.length; i++) {
        cur[0] = i;
        for (let j = 1; j <= t.length; j++) {
            const cost = s[i - 1] === t[j - 1] ? 0 : 1;
            cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        }
        const swap = prev;
        prev = cur;
        cur = swap;
    }
    return prev[t.length];
}

export function similarity(a: string, b: string): number {
    if (!a || !b) return 0;
    const max = Math.max(Array.from(a).length, Array.from(b).length);
    if (max === 0) return 1;
    return 1 - levenshtein(a, b) / max;
}

/* ------------------------------------------------------------------ */
/* Landmark matching                                                   */
/* ------------------------------------------------------------------ */

export interface DetailedMatch {
    name: string;
    score: number;
    index: number;   // word index in normalized text
    length: number;  // number of words in the matched window
    tokenPrefix?: boolean;
}

function matchLandmarksDetailed(normalized: string): DetailedMatch[] {
    const words = normalized ? normalized.split(' ') : [];
    if (words.length === 0) return [];

    const best = new Map<string, DetailedMatch>();

    for (let i = 0; i < words.length; i++) {
        for (let n = 1; n <= 3 && i + n <= words.length; n++) {
            const window = words.slice(i, i + n).join(' ');
            if (window.length < MIN_WINDOW_CHARS) continue;

            for (const { alias, name } of ALIAS_LIST) {
                const score = similarity(window, alias);
                const tokenPrefix = n === 1 && alias.startsWith(`${window} `);
                if (score < MIN_WINDOW_SCORE && !tokenPrefix) continue;
                // Avoid accidental 2-word noise (e.g. "udhna pe" ~ "udhna gate" at 0.6) beating a 1-word prefix.
                if (n > 1 && score < 0.75) continue;
                const current = best.get(name);
                if (
                    !current ||
                    score > current.score + 1e-9 ||
                    (Math.abs(score - current.score) <= 1e-9 && i < current.index)
                ) {
                    best.set(name, { name, score, index: i, length: n, tokenPrefix });
                }
            }
        }
    }

    return [...best.values()].sort((a, b) => b.score - a.score || a.index - b.index);
}

export function matchLandmark(text: string): { name: string; score: number }[] {
    return matchLandmarksDetailed(normalize(text))
        .slice(0, 3)
        .map(({ name, score }) => ({ name, score }));
}

/* ------------------------------------------------------------------ */
/* Per-span analysis — ambiguity is per text span, not global          */
/* ------------------------------------------------------------------ */

export interface MatchAnalysis {
    accepted: DetailedMatch[];
    ambiguousCandidates: string[] | null;
    ambiguousIndex: number | null;
}

export function analyzeMatches(detailed: DetailedMatch[]): MatchAnalysis {
    if (detailed.length === 0) {
        return { accepted: [], ambiguousCandidates: null, ambiguousIndex: null };
    }

    // Group by span (start index + length).
    const spans = new Map<string, DetailedMatch[]>();
    for (const m of detailed) {
        const key = `${m.index}-${m.length}`;
        if (!spans.has(key)) spans.set(key, []);
        spans.get(key)!.push(m);
    }

    const accepted: DetailedMatch[] = [];
    let ambiguousCandidates: string[] | null = null;
    let ambiguousIndex: number | null = null;

    const orderedKeys = [...spans.keys()].sort((a, b) => {
        const aTop = spans.get(a)!.reduce((best, m) => Math.max(best, m.score), 0);
        const bTop = spans.get(b)!.reduce((best, m) => Math.max(best, m.score), 0);
        if (Math.abs(bTop - aTop) > 1e-9) return bTop - aTop;
        const [ai, al] = a.split('-').map(Number);
        const [bi, bl] = b.split('-').map(Number);
        return bl - al || ai - bi;
    });

    for (const key of orderedKeys) {
        const group = spans.get(key)!.slice().sort((a, b) => b.score - a.score);
        const [top, second] = group;

        const overlaps = accepted.some(
            (a) => top.index < a.index + a.length && top.index + top.length > a.index,
        );
        if (overlaps) continue;

        const prefixMatches = group.filter((m) => m.tokenPrefix);
        const prefixAmbiguity = prefixMatches.length >= 2;

        if (top.score < LANDMARK_MIN_CONFIDENCE && !prefixAmbiguity) continue;

        // Competing landmark on the SAME span with similar score (or shared prefix) ⇒ ambiguous.
        if (prefixAmbiguity) {
            if (!ambiguousCandidates) {
                ambiguousCandidates = prefixMatches.map((m) => m.name);
                ambiguousIndex = top.index;
            }
            continue;
        }
        if (second && top.score - second.score <= AMBIGUITY_MARGIN) {
            if (!ambiguousCandidates) {
                ambiguousCandidates = group.map((m) => m.name);
                ambiguousIndex = top.index;
            }
            continue;
        }

        accepted.push(top);
    }

    accepted.sort((a, b) => a.index - b.index);
    return { accepted, ambiguousCandidates, ambiguousIndex };
}

/* ------------------------------------------------------------------ */
/* Language detection                                                  */
/* ------------------------------------------------------------------ */

const GUJARATI_CHAR = /[\u0A80-\u0AFF]/g;
const DEVANAGARI_CHAR = /[\u0900-\u097F]/g;

const ROMAN_HINDI = [
    'hai', 'nahi', 'nahin', 'pani', 'paani', 'rasta', 'sadak', 'ke', 'se',
    'tak', 'kya', 'band', 'karo', 'ghutne', 'ghutna', 'kamar', 'paas',
    'mein', 'gira', 'giri', 'bhara', 'pe', 'par',
];
const ROMAN_GUJARATI = [
    'chhe', 'che', 'nathi', 'su', 'kem', 'cho', 'rasto', 'pani', 'darwaja',
    'ma', 'thi', 'aavi', 'gayo', 'khabar', 'bharyu', 'sudhi',
];

function countMatches(text: string, re: RegExp): number {
    const m = text.match(re);
    return m ? m.length : 0;
}

function detectLanguage(normalized: string, hint?: Lang): Lang {
    const gu = countMatches(normalized, GUJARATI_CHAR);
    const dev = countMatches(normalized, DEVANAGARI_CHAR);

    // Non-tied script wins outright.
    if (gu > dev) return 'gu';
    if (dev > gu) return 'hi';

    // Tie (both zero OR both equal): use hint.
    if (gu > 0 && gu === dev) return hint ?? 'gu';

    // Both zero: fall to Roman keywords, then hint, then English.
    const wordSet = new Set(normalized ? normalized.split(' ') : []);
    let hiScore = 0;
    let guScore = 0;
    for (const w of ROMAN_HINDI) if (wordSet.has(w)) hiScore++;
    for (const w of ROMAN_GUJARATI) if (wordSet.has(w)) guScore++;

    if (hiScore > guScore) return 'hi';
    if (guScore > hiScore) return 'gu';
    return hint ?? 'en';
}

/* ------------------------------------------------------------------ */
/* Yes / no                                                            */
/* ------------------------------------------------------------------ */

const YES_TERMS = [
    'yes', 'yeah', 'yep', 'yup', 'ok', 'okay', 'sure', 'correct',
    'haan', 'han', 'ha', 'haa', 'bilkul', 'sahi', 'thik',
    'हाँ', 'हां', 'जी हाँ', 'सही', 'बिल्कुल', 'ठीक',
    'હા', 'હાં', 'જી હા', 'સાચું', 'બરાબર', 'ઠીક',
];
const NO_TERMS = [
    'no', 'nope', 'nah', 'nahi', 'nahin', 'na', 'galat', 'wrong', 'cancel',
    'नहीं', 'नही', 'ना', 'गलत',
    'નહીં', 'ના', 'ખોટું',
];

function detectYesNo(normalized: string): boolean | undefined {
    if (!normalized) return undefined;
    if (normalized.split(' ').length > 3) return undefined;
    const padded = ` ${normalized} `;
    for (const term of NO_TERMS) if (padded.includes(` ${term} `)) return false;
    for (const term of YES_TERMS) if (padded.includes(` ${term} `)) return true;
    return undefined;
}

/* ------------------------------------------------------------------ */
/* Hazard / depth keyword tables                                       */
/* ------------------------------------------------------------------ */

const HAZARD_TERMS: { kind: Hazard; terms: string[] }[] = [
    {
        kind: 'fallen_wire',
        terms: [
            'fallen wire', 'live wire', 'electric wire', 'wire down', 'wire gira',
            'wire gir', 'taar giri', 'tar giri', 'giri hui taar', 'bijli ka taar',
            'वायर गिर', 'तार गिर', 'बिजली का तार', 'टूटा तार', 'गिरा तार',
            'તાર પડ્ય', 'તાર તૂટ', 'વીજળીનો તાર', 'પડેલો તાર',
        ],
    },
    {
        kind: 'open_manhole',
        terms: [
            'open manhole', 'manhole open', 'manhole', 'gutter open', 'gutter khola',
            'मैनहोल', 'गटर खुली', 'ગટર ખુલ્લી', 'મેનહોલ',
        ],
    },
    {
        kind: 'flooded_underpass',
        terms: [
            'flooded underpass', 'underpass flooded', 'underpass', 'subway flooded',
            'अंडरपास', 'અંડરપાસ',
        ],
    },
    {
        kind: 'blocked_drain',
        terms: [
            'blocked drain', 'drain blocked', 'choked drain', 'clogged drain',
            'naali band', 'nali band', 'gatar band',
            'नाली बंद', 'गटर बंद', 'ગટર બંધ', 'નાળી બંધ',
        ],
    },
    {
        kind: 'waterlogging',
        terms: [
            'waterlogging', 'water logged', 'waterlogged', 'road flooded',
            'flooded', 'paani bhara', 'pani bhara', 'paani bhar', 'pani bhar',
            'paani', 'pani', 'पानी भरा', 'पानी भर', 'पानी',
            'પાણી ભરાય', 'પાણી ભરાયું', 'પાણી',
        ],
    },
];

const DEPTH_TERMS: { depth: Depth; terms: string[] }[] = [
    { depth: 'waist', terms: ['kamar', 'waist', 'कमर', 'કમર'] },
    { depth: 'knee', terms: ['ghutne', 'ghutna', 'knee', 'घुटने', 'घुटन', 'ઘૂંટણ', 'ઘુટણ'] },
    { depth: 'ankle', terms: ['takhan', 'takhna', 'ankle', 'टखना', 'ટખણ'] },
    {
        depth: 'vehicle_stuck',
        terms: [
            'vehicle stuck', 'car stuck', 'bike stuck', 'gaadi fas', 'gaadi phas',
            'gadi fas', 'गाड़ी फंस', 'ગાડી ફસાઈ', 'ફસાયેલી ગાડી',
        ],
    },
];

function detectHazard(normalized: string): Hazard | undefined {
    if (!normalized) return undefined;
    for (const { kind, terms } of HAZARD_TERMS) {
        for (const term of terms) if (normalized.includes(term)) return kind;
    }
    return undefined;
}

function detectDepth(normalized: string): Depth | undefined {
    if (!normalized) return undefined;
    for (const { depth, terms } of DEPTH_TERMS) {
        for (const term of terms) if (normalized.includes(term)) return depth;
    }
    return undefined;
}

/* ------------------------------------------------------------------ */
/* Intent                                                              */
/* ------------------------------------------------------------------ */

const ROUTE_MARKERS = [
    'road', 'route', 'rasta', 'rasto', 'from',
    'रास्ता', 'सड़क', 'मार्ग',
    'રસ્તો', 'રસ્તા', 'સડક',
];

const REPORT_MARKERS = [
    'report', 'complaint', 'batao', 'bataiye', 'khabar',
    'रिपोर्ट', 'જાણ', 'રિપોર્ટ',
];

function hasWord(normalized: string, list: string[]): boolean {
    const padded = ` ${normalized} `;
    return list.some((w) => padded.includes(` ${w} `));
}

/* ------------------------------------------------------------------ */
/* Route extraction (connectors may precede OR follow the landmark)    */
/* ------------------------------------------------------------------ */

const PRECEDING_START = ['from'];
const FOLLOWING_START = ['se', 'thi', 'से', 'થી'];
const PRECEDING_DEST = ['to'];
const FOLLOWING_DEST = ['tak', 'sudhi', 'तक', 'सुधी', 'સુધી'];

interface RoleMatch extends DetailedMatch {
    role?: 'start' | 'destination';
}

function extractRoute(
    normalized: string,
    matches: DetailedMatch[],
): { start?: string; destination?: string } {
    if (matches.length === 0) return {};
    const words = normalized.split(' ');

    const withRole: RoleMatch[] = matches.map((m) => {
        const prevIdx = m.index - 1;
        const nextIdx = m.index + m.length;
        const prev = prevIdx >= 0 ? words[prevIdx] : '';
        const next = nextIdx < words.length ? words[nextIdx] : '';

        let role: RoleMatch['role'];
        // Check following postpositions (Hindi/Gujarati) and preceding prepositions (English)
        // so a postposition after landmark 1 doesn't mislabel landmark 2 as start.
        if (FOLLOWING_START.includes(next) || PRECEDING_START.includes(prev)) {
            role = 'start';
        } else if (FOLLOWING_DEST.includes(next) || PRECEDING_DEST.includes(prev)) {
            role = 'destination';
        }
        return { ...m, role };
    });

    const byName = new Map<string, RoleMatch>();
    for (const item of withRole) {
        const existing = byName.get(item.name);
        if (!existing || (!existing.role && item.role)) byName.set(item.name, item);
    }
    const unique = [...byName.values()].sort((a, b) => a.index - b.index);

    const starts = unique.filter((u) => u.role === 'start');
    const dests = unique.filter((u) => u.role === 'destination');

    if (starts.length > 0 && dests.length > 0) {
        if (starts[0].name !== dests[0].name) {
            return { start: starts[0].name, destination: dests[0].name };
        }
        const altDest = dests.find((d) => d.name !== starts[0].name);
        if (altDest) return { start: starts[0].name, destination: altDest.name };
        const altStart = starts.find((s) => s.name !== dests[0].name);
        if (altStart) return { start: altStart.name, destination: dests[0].name };
        return starts[0].score >= dests[0].score
            ? { start: starts[0].name }
            : { destination: dests[0].name };
    }
    if (starts.length > 0) return { start: starts[0].name };
    if (dests.length > 0) return { destination: dests[0].name };

    if (unique.length === 1) return { destination: unique[0].name };
    return { start: unique[0].name, destination: unique[unique.length - 1].name };
}

/* ------------------------------------------------------------------ */
/* Public entry point                                                  */
/* ------------------------------------------------------------------ */

export function parseTranscript(text: string, langHint?: Lang): Parsed {
    const raw = text ?? '';
    const question = raw.includes('?') || raw.includes('\u061F');
    const normalized = normalize(raw);
    const language = detectLanguage(normalized, langHint);

    const base: Parsed = {
        language,
        intent: 'other',
        confidence: 0.3,
    };

    const yesNo = detectYesNo(normalized);
    if (yesNo !== undefined) {
        return { ...base, intent: yesNo ? 'yes' : 'no', confidence: 0.9 };
    }

    const hazard = detectHazard(normalized);
    const depth = detectDepth(normalized);

    const detailed = matchLandmarksDetailed(normalized);
    const analysis = analyzeMatches(detailed);

    let intent: Intent;
    if (hazard || depth) intent = 'report';
    else if (hasWord(normalized, REPORT_MARKERS)) intent = 'report';
    else if (question || hasWord(normalized, ROUTE_MARKERS)) intent = 'ask';
    else if (analysis.accepted.length >= 2) intent = 'ask';
    else intent = 'other';

    const parsed: Parsed = { ...base, intent, confidence: 0.3 };
    if (hazard) parsed.hazard = hazard;
    if (depth) parsed.depth = depth;

    if (analysis.ambiguousCandidates) {
        parsed.candidates = analysis.ambiguousCandidates.slice(0, 3);
        parsed.confidence = 0.55;
        if (intent === 'ask' && analysis.accepted.length > 0) {
            const route = extractRoute(normalized, analysis.accepted);
            if (route.destination) parsed.destination = route.destination;
        }
    } else if (analysis.accepted.length > 0) {
        const top = analysis.accepted[0];
        parsed.confidence = Math.min(0.95, top.score);

        if (intent === 'ask') {
            const route = extractRoute(normalized, analysis.accepted);
            if (route.start) parsed.landmark = route.start;
            if (route.destination) parsed.destination = route.destination;
        } else {
            parsed.landmark = top.name;
        }
    }

    return parsed;
}