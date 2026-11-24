import { describe, expect, it } from 'vitest';
import { buildAnswer, MAX_WORDS, wordCount } from './answer';
import type { HazardFact, Lang, RouteFacts } from './types';

const LANGS: Lang[] = ['en', 'hi', 'gu'];

const PROHIBITED = [
    'safe', 'safety', 'surakshit', 'surekshit',
    'सुरक्षित', 'સુરક્ષિત',
];

function facts(over: Partial<RouteFacts> = {}): RouteFacts {
    return {
        hazards: [],
        noReports: true,
        ...over,
    };
}

function hazard(over: Partial<HazardFact> = {}): HazardFact {
    return {
        landmark: 'Udhna Darwaja',
        hazard: 'waterlogging',
        depth: 'knee',
        ageMin: 5,
        confirmed: false,
        ...over,
    };
}

describe('buildAnswer', () => {
    it('handles the no-report case in every language', () => {
        for (const language of LANGS) {
            const out = buildAnswer(facts(), language);
            expect(out.length).toBeGreaterThan(0);
            expect(wordCount(out)).toBeLessThan(MAX_WORDS);
            expect(out.toLowerCase()).toContain(
                language === 'en' ? 'no recent reports' : language === 'hi' ? 'कोई रिपोर्ट' : 'રિપોર્ટ',
            );
        }
    });

    it('attributes an unconfirmed hazard to a single caller', () => {
        const out = buildAnswer(facts({ hazards: [hazard()], noReports: false }), 'en');
        expect(out).toContain('unconfirmed');
        expect(out).toContain('one caller');
        expect(out).toContain('Udhna Darwaja');
        expect(out).toContain('knee-deep water');
        expect(out).toContain('5 min ago');
        expect(wordCount(out)).toBeLessThan(MAX_WORDS);
    });

    it('marks a confirmed hazard as confirmed', () => {
        const out = buildAnswer(
            facts({ hazards: [hazard({ confirmed: true })], noReports: false }),
            'en',
        );
        expect(out).toContain('confirmed');
        expect(out).not.toContain('one caller');
        expect(wordCount(out)).toBeLessThan(MAX_WORDS);
    });

    it('renders every hazard and depth in every language', () => {
        const cases: HazardFact[] = [
            hazard({ hazard: 'fallen_wire', depth: undefined }),
            hazard({ hazard: 'open_manhole', depth: undefined }),
            hazard({ hazard: 'flooded_underpass', depth: undefined }),
            hazard({ hazard: 'blocked_drain', depth: undefined }),
            hazard({ hazard: 'waterlogging', depth: 'ankle' }),
            hazard({ hazard: 'waterlogging', depth: 'knee' }),
            hazard({ hazard: 'waterlogging', depth: 'waist' }),
            hazard({ hazard: 'waterlogging', depth: 'vehicle_stuck' }),
            hazard({ hazard: 'waterlogging', depth: undefined }),
        ];
        for (const language of LANGS) {
            for (const h of cases) {
                const out = buildAnswer(facts({ hazards: [h], noReports: false }), language);
                expect(out.length).toBeGreaterThan(0);
                expect(wordCount(out)).toBeLessThan(MAX_WORDS);
            }
        }
    });

    it('represents the highest-priority fact and counts the rest', () => {
        const out = buildAnswer(
            facts({
                hazards: [
                    hazard({ hazard: 'fallen_wire', depth: undefined, confirmed: true }),
                    hazard({ hazard: 'waterlogging', depth: 'waist' }),
                ],
                noReports: false,
            }),
            'en',
        );
        expect(out).toContain('fallen wire');
        expect(out).toContain('1 more hazard');
        expect(wordCount(out)).toBeLessThan(MAX_WORDS);
    });

    it('adds a cleared clause with age only when clearedVia is present', () => {
        const withAlt = buildAnswer(
            facts({
                hazards: [hazard()],
                noReports: false,
                clearedVia: { landmark: 'Majura Gate', ageMin: 4 },
            }),
            'en',
        );
        expect(withAlt).toContain('Majura Gate');
        expect(withAlt).toMatch(/4 min ago/);
        expect(wordCount(withAlt)).toBeLessThan(MAX_WORDS);

        const withoutAlt = buildAnswer(facts({ hazards: [hazard()], noReports: false }), 'en');
        expect(withoutAlt.toLowerCase()).not.toContain('cleared');

        const emptyWithAlt = buildAnswer(
            facts({ clearedVia: { landmark: 'Athwa Gate', ageMin: 3 } }),
            'en',
        );
        expect(emptyWithAlt).toContain('Athwa Gate');
        expect(emptyWithAlt).toMatch(/3 min ago/);
        expect(emptyWithAlt.toLowerCase()).toContain('one report says');
        expect(wordCount(emptyWithAlt)).toBeLessThan(MAX_WORDS);
    });

    it('never exceeds MAX_WORDS-1 words and never mentions prohibited or cleaning words', () => {
        const variants: RouteFacts[] = [
            facts(),
            facts({ hazards: [hazard()], noReports: false }),
            facts({ hazards: [hazard({ confirmed: true })], noReports: false }),
            facts({ hazards: [hazard(), hazard({ hazard: 'fallen_wire' })], noReports: false }),
            facts({ hazards: [hazard()], noReports: false, clearedVia: { landmark: 'Majura Gate', ageMin: 4 } }),
            facts({ clearedVia: { landmark: 'Athwa Gate', ageMin: 3 } }),
        ];

        const cleaningWords = ['cleaning', 'safai', 'सफ़ाई', 'સફાઈ'];
        for (const language of LANGS) {
            for (const f of variants) {
                const out = buildAnswer(f, language);
                expect(wordCount(out)).toBeLessThan(MAX_WORDS);
                const lower = out.toLowerCase();
                for (const bad of PROHIBITED) expect(lower).not.toContain(bad);
                for (const clean of cleaningWords) expect(lower).not.toContain(clean);
            }
        }
    });
});
