
import { describe, expect, it } from 'vitest';
import {
    levenshtein,
    matchLandmark,
    normalize,
    parseTranscript,
} from './parser';

describe('normalize', () => {
    it('lowercases, strips punctuation and collapses whitespace', () => {
        expect(normalize('  Udhna   Station, ke paas!? ')).toBe('udhna station ke paas');
    });

    it('preserves Gujarati letters and vowel marks', () => {
        const out = normalize('ઉધના દરવાજા પાસે ઘૂંટણ સુધી પાણી!');
        expect(out).toContain('ઉધના');
        expect(out).toContain('ઘૂંટણ');
        expect(out).not.toContain('!');
    });

    it('preserves Devanagari vowel marks', () => {
        const out = normalize('उधना स्टेशन के पास घुटनों तक पानी है।');
        expect(out).toContain('घुटनों');
        expect(out).toContain('पानी');
    });
});

describe('levenshtein', () => {
    it('is zero for identical strings', () => {
        expect(levenshtein('udhna', 'udhna')).toBe(0);
    });
    it('handles empty strings', () => {
        expect(levenshtein('', '')).toBe(0);
        expect(levenshtein('abc', '')).toBe(3);
        expect(levenshtein('', 'abc')).toBe(3);
    });
    it('counts insertion, deletion and substitution', () => {
        expect(levenshtein('udna', 'udhna')).toBe(1);
        expect(levenshtein('udhna', 'udna')).toBe(1);
        expect(levenshtein('udhna', 'udhnu')).toBe(1);
    });
});

describe('parseTranscript — reports', () => {
    it('parses a Hindi waterlogging report', () => {
        const p = parseTranscript('Udhna station ke paas road paani se bhara hai, ghutne tak');
        expect(p.language).toBe('hi');
        expect(p.intent).toBe('report');
        expect(p.landmark).toBe('Udhna Station');
        expect(p.hazard).toBe('waterlogging');
        expect(p.depth).toBe('knee');
    });

    it('tolerates the "Udna" typo and reads waist depth', () => {
        const p = parseTranscript('Udna station pe pani bhara hai kamar tak');
        expect(p.landmark).toBe('Udhna Station');
        expect(p.depth).toBe('waist');
    });

    it('parses a Gujarati-script report', () => {
        const p = parseTranscript('ઉધના દરવાજા પાસે પાણી ભરાયું છે ઘૂંટણ સુધી');
        expect(p.language).toBe('gu');
        expect(p.intent).toBe('report');
        expect(p.landmark).toBe('Udhna Darwaja');
        expect(p.hazard).toBe('waterlogging');
        expect(p.depth).toBe('knee');
    });

    it('does not downgrade specific hazards to waterlogging', () => {
        const wire = parseTranscript('udhna station pe wire gira hai');
        expect(wire.hazard).toBe('fallen_wire');

        const manhole = parseTranscript('open manhole near majura gate');
        expect(manhole.hazard).toBe('open_manhole');
        expect(manhole.landmark).toBe('Majura Gate');
    });

    it('detects vehicle stuck as a depth (not a hazard)', () => {
        const p = parseTranscript('udhna station pe gaadi fas gayi pani mein');
        expect(p.hazard).toBe('waterlogging');
        expect(p.depth).toBe('vehicle_stuck');
    });
});

describe('parseTranscript — route questions', () => {
    it('extracts start and destination from a road question', () => {
        const p = parseTranscript('is the road from Udhna Darwaja to Surat station safe');
        expect(p.intent).toBe('ask');
        expect(p.landmark).toBe('Udhna Darwaja');
        expect(p.destination).toBe('Surat Railway Station');
        expect(p.candidates).toBeUndefined();
    });

    it('sets destination only when a single landmark is named', () => {
        const p = parseTranscript('is the road to Udhna station safe');
        expect(p.intent).toBe('ask');
        expect(p.destination).toBe('Udhna Station');
        expect(p.landmark).toBeUndefined();
    });

    it('uses "from" to mark the start even without a destination', () => {
        const p = parseTranscript('road from Majura Gate');
        expect(p.intent).toBe('ask');
        expect(p.landmark).toBe('Majura Gate');
        expect(p.destination).toBeUndefined();
    });

    it('handles Hindi postposition connector (से / तक)', () => {
        const p = parseTranscript('उधना दरवाजा से सूरत स्टेशन तक सड़क');
        expect(p.landmark).toBe('Udhna Darwaja');
        expect(p.destination).toBe('Surat Railway Station');
    });

    it('recognises question-mark ask intent without route keywords', () => {
        expect(parseTranscript('udhna station?').intent).toBe('ask');
        expect(parseTranscript('udhna station').intent).toBe('other');
    });
});

describe('parseTranscript — yes / no', () => {
    it('maps yes to intent="yes"', () => {
        expect(parseTranscript('haan').intent).toBe('yes');
        expect(parseTranscript('હા').intent).toBe('yes');
        expect(parseTranscript('yes').intent).toBe('yes');
    });
    it('maps no to intent="no"', () => {
        expect(parseTranscript('नहीं').intent).toBe('no');
        expect(parseTranscript('ના').intent).toBe('no');
        expect(parseTranscript('no').intent).toBe('no');
    });
});

describe('parseTranscript — ambiguity and noise', () => {
    it('flags bare "Udhna", "ઉધના", and "उधना" as ambiguous without committing', () => {
        for (const text of ['Udhna', 'ઉધના', 'उधना']) {
            const p = parseTranscript(text);
            expect(p.candidates).toBeDefined();
            expect(p.candidates).toContain('Udhna Station');
            expect(p.candidates).toContain('Udhna Darwaja');
            expect(p.landmark).toBeUndefined();
            expect(p.destination).toBeUndefined();
            expect(p.confidence).toBeLessThan(0.6);
        }
    });

    it('resolves "Udna station" and "Udhana darwaja" with no candidates', () => {
        const st = parseTranscript('Udna station');
        expect(st.landmark).toBe('Udhna Station');
        expect(st.confidence).toBeGreaterThanOrEqual(0.6);
        expect(st.candidates).toBeUndefined();

        const dw = parseTranscript('Udhana darwaja');
        expect(dw.landmark).toBe('Udhna Darwaja');
        expect(dw.confidence).toBeGreaterThanOrEqual(0.6);
        expect(dw.candidates).toBeUndefined();
    });

    it('keeps ambiguity inside a full report while extracting hazard and depth', () => {
        const p = parseTranscript('Udhna pe paani bhara hai ghutne tak');
        expect(p.candidates).toContain('Udhna Station');
        expect(p.candidates).toContain('Udhna Darwaja');
        expect(p.landmark).toBeUndefined();
        expect(p.hazard).toBe('waterlogging');
        expect(p.depth).toBe('knee');
    });

    it('keeps ambiguity on start inside a route question while preserving destination', () => {
        const p = parseTranscript('is the road from Udhna to Majura Gate safe');
        expect(p.intent).toBe('ask');
        expect(p.candidates).toContain('Udhna Station');
        expect(p.candidates).toContain('Udhna Darwaja');
        expect(p.landmark).toBeUndefined();
        expect(p.destination).toBe('Majura Gate');
    });

    it('does not assign a low-confidence landmark or candidates to unrelated text', () => {
        for (const text of ['', '   ', 'the weather is nice today']) {
            const p = parseTranscript(text);
            expect(p.intent).toBe('other');
            expect(p.landmark).toBeUndefined();
            expect(p.candidates).toBeUndefined();
            expect(p.hazard).toBeUndefined();
        }
    });

    it('recognises all five hazards and four depths', () => {
        expect(parseTranscript('flooded underpass near Adajan').hazard).toBe('flooded_underpass');
        expect(parseTranscript('blocked drain near Varachha').hazard).toBe('blocked_drain');
        expect(parseTranscript('ankle deep water near Piplod').depth).toBe('ankle');
    });
});

describe('matchLandmark', () => {
    it('returns at most three matches sorted by score', () => {
        const m = matchLandmark('udhna station');
        expect(m.length).toBeLessThanOrEqual(3);
        expect(m[0].name).toBe('Udhna Station');
        expect(m[0].score).toBeGreaterThan(m[1]?.score ?? 0);
    });

    it('keeps distinguishing words apart', () => {
        const m = matchLandmark('udhna darwaja');
        expect(m[0].name).toBe('Udhna Darwaja');
        expect(m[0].score).toBeCloseTo(1, 5);
    });
});