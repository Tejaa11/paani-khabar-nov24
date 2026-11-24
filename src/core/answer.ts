import { labelOf } from './landmarks';
import type { Depth, Hazard, HazardFact, Lang, RouteFacts } from './types';

export const MAX_WORDS = 25;

export function wordCount(text: string): number {
    return text.trim().split(/\s+/).filter(Boolean).length;
}

export function hazardPhrase(hazard: Hazard, depth: Depth | undefined, language: Lang): string {
    if (hazard === 'waterlogging') {
        if (depth === 'ankle') return { en: 'ankle-deep water', hi: 'टखने तक पानी', gu: 'ટખણ સુધી પાણી' }[language];
        if (depth === 'knee') return { en: 'knee-deep water', hi: 'घुटनों तक पानी', gu: 'ઘૂંટણ સુધી પાણી' }[language];
        if (depth === 'waist') return { en: 'waist-deep water', hi: 'कमर तक पानी', gu: 'કમર સુધી પાણી' }[language];
        if (depth === 'vehicle_stuck') return { en: 'vehicles stuck in water', hi: 'पानी में गाड़ियाँ फंसी', gu: 'પાણીમાં ગાડીઓ ફસાયેલી' }[language];
        return { en: 'waterlogging', hi: 'पानी भरा', gu: 'પાણી ભરાયેલું' }[language];
    }
    if (hazard === 'fallen_wire') return { en: 'fallen wire', hi: 'गिरा हुआ तार', gu: 'પડેલો તાર' }[language];
    if (hazard === 'flooded_underpass') return { en: 'flooded underpass', hi: 'अंडरपास में पानी', gu: 'અંડરપાસમાં પાણી' }[language];
    if (hazard === 'blocked_drain') return { en: 'blocked drain', hi: 'नाली बंद', gu: 'ગટર બંધ' }[language];
    return { en: 'open manhole', hi: 'खुला मैनहोल', gu: 'ખુલ્લું મેનહોલ' }[language];
}

function agePhrase(minutes: number, language: Lang): string {
    const n = Math.max(0, Math.round(minutes));
    if (language === 'hi') return `${n} मिनट पहले`;
    if (language === 'gu') return `${n} મિનિટ પહેલાં`;
    return `${n} min ago`;
}

function confirmationPhrase(confirmed: boolean, language: Lang): string {
    if (confirmed) return { en: 'confirmed', hi: 'पुष्ट', gu: 'પુષ્ટ' }[language];
    return { en: 'one caller, unconfirmed', hi: 'एक कॉलर, अपुष्ट', gu: 'એક કૉલર, અપુષ્ટ' }[language];
}

function hazardSentence(h: HazardFact, language: Lang): string {
    const name = labelOf(h.landmark, language);
    const phrase = hazardPhrase(h.hazard, h.depth, language);
    const age = agePhrase(h.ageMin, language);
    const conf = confirmationPhrase(h.confirmed, language);
    return `${name}: ${phrase}, ${age}, ${conf}.`;
}

function moreHazards(n: number, language: Lang): string {
    if (language === 'hi') return `${n} और खतरे।`;
    if (language === 'gu') return `વધુ ${n} જોખમ.`;
    return `${n} more hazard${n === 1 ? '' : 's'}.`;
}

function clearedClause(c: { landmark: string; ageMin: number }, language: Lang): string {
    const name = labelOf(c.landmark, language);
    const age = agePhrase(c.ageMin, language);
    if (language === 'hi') return `${name} पर ${age} रास्ता खुलने की एक रिपोर्ट।`;
    if (language === 'gu') return `${name} પર ${age} રસ્તો ખૂલ્યાનો એક રિપોર્ટ.`;
    return `One report says ${name} cleared, ${age}.`;
}

function noReportsSentence(language: Lang): string {
    if (language === 'hi') return 'हाल में कोई रिपोर्ट नहीं। सड़क साफ़ है यह पक्का नहीं।';
    if (language === 'gu') return 'તાજેતરમાં કોઈ રિપોર્ટ નથી. રસ્તો સાફ છે એ નિશ્ચિત નથી.';
    return 'No recent reports. That does not confirm the road is clear.';
}

/* ------------------------------------------------------------------ */
/* Compose under strict < MAX_WORDS                                    */
/* ------------------------------------------------------------------ */

function compose(primary: string, extra: string | null): string {
    if (!extra) return primary;
    const joined = `${primary} ${extra}`;
    return wordCount(joined) < MAX_WORDS ? joined : primary;
}

export function buildAnswer(facts: RouteFacts, language: Lang): string {
    if (facts.hazards.length === 0) {
        const base = noReportsSentence(language);
        if (facts.clearedVia) {
            return compose(base, clearedClause(facts.clearedVia, language));
        }
        return base;
    }

    const primary = hazardSentence(facts.hazards[0], language);

    if (facts.hazards.length > 1) {
        return compose(primary, moreHazards(facts.hazards.length - 1, language));
    }
    if (facts.clearedVia) {
        return compose(primary, clearedClause(facts.clearedVia, language));
    }
    return primary;
}
