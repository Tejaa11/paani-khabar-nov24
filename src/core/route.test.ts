import { describe, expect, it } from 'vitest';
import { distPointToSegment, routeFacts } from './route';
import type { Landmark, Report } from './types';

const T0 = 1_700_000_000_000;

function report(over: Partial<Report> = {}): Report {
    return {
        id: `id-${Math.random()}`,
        landmark: 'X',
        hazard: 'waterlogging',
        depth: 'knee',
        callerIds: ['c1'],
        createdAt: T0,
        lastConfirmedAt: T0,
        ...over,
    };
}

function lookupFrom(coords: Record<string, { lat: number; lng: number }>) {
    return (name: string): Landmark | undefined => {
        const c = coords[name];
        if (!c) return undefined;
        return { name, lat: c.lat, lng: c.lng };
    };
}

describe('distPointToSegment', () => {
    const a = { lat: 21.0, lng: 72.8 };
    const b = { lat: 21.1, lng: 72.8 };

    it('is zero for a point on the segment', () => {
        expect(distPointToSegment({ lat: 21.05, lng: 72.8 }, a, b)).toBeCloseTo(0, 6);
    });

    it('measures to the nearest endpoint when beyond the ends', () => {
        expect(distPointToSegment({ lat: 20.9, lng: 72.8 }, a, b)).toBeCloseTo(0.1 * 110.57, 4);
        expect(distPointToSegment({ lat: 21.2, lng: 72.8 }, a, b)).toBeCloseTo(0.1 * 110.57, 4);
    });

    it('handles a zero-length segment', () => {
        expect(distPointToSegment({ lat: 21.01, lng: 72.8 }, a, a)).toBeCloseTo(0.01 * 110.57, 4);
    });
});

describe('routeFacts filtering', () => {
    // origin a.lat = 21.0 -> scale = 111.32 * cos(21.0°) ≈ 103.926 km/deg; 1.5 km ≈ 0.0144333°, 1.6 km ≈ 0.0153955°.
    const coords = {
        Start: { lat: 21.0, lng: 72.8 },
        End: { lat: 21.1, lng: 72.8 },
        At1_5: { lat: 21.05, lng: 72.8144333 },
        At1_6: { lat: 21.05, lng: 72.8154012 },
    };
    const lookup = lookupFrom(coords);

    it('includes a report at exactly 1.5 km', () => {
        const facts = routeFacts(
            'Start',
            'End',
            [report({ landmark: 'At1_5', lastConfirmedAt: T0 })],
            T0 + 60_000,
            lookup,
        );
        expect(facts.hazards.map((h) => h.landmark)).toEqual(['At1_5']);
        expect(facts.noReports).toBe(false);
    });

    it('excludes a report at 1.6 km', () => {
        const facts = routeFacts(
            'Start',
            'End',
            [report({ landmark: 'At1_6', lastConfirmedAt: T0 })],
            T0 + 60_000,
            lookup,
        );
        expect(facts.hazards).toEqual([]);
        expect(facts.noReports).toBe(true);
    });

    it('excludes expired reports', () => {
        const facts = routeFacts(
            'Start',
            'End',
            [report({ landmark: 'At1_5', lastConfirmedAt: T0 - 31 * 60_000 })],
            T0,
            lookup,
        );
        expect(facts.hazards).toEqual([]);
    });

    it('excludes cleared reports from hazards', () => {
        const facts = routeFacts(
            'Start',
            'End',
            [report({ landmark: 'At1_5', clearedAt: T0 - 60_000, lastConfirmedAt: T0 - 60_000 })],
            T0,
            lookup,
        );
        expect(facts.hazards).toEqual([]);
    });

    it('records clearedVia with age within 3 km', () => {
        const facts = routeFacts(
            'Start',
            'End',
            [report({ landmark: 'At1_5', clearedAt: T0 - 2 * 60_000, lastConfirmedAt: T0 - 10 * 60_000 })],
            T0,
            lookup,
        );
        expect(facts.clearedVia).toEqual({ landmark: 'At1_5', ageMin: 2 });
    });

    it('ignores old or distant cleared evidence', () => {
        const farLookup = lookupFrom({ ...coords, Distant: { lat: 21.05, lng: 72.9 } });

        const old = routeFacts(
            'Start',
            'End',
            [report({ landmark: 'At1_5', clearedAt: T0 - 40 * 60_000, lastConfirmedAt: T0 - 40 * 60_000 })],
            T0,
            lookup,
        );
        expect(old.clearedVia).toBeUndefined();

        const far = routeFacts(
            'Start',
            'End',
            [report({ landmark: 'Distant', clearedAt: T0 - 60_000, lastConfirmedAt: T0 - 60_000 })],
            T0,
            farLookup,
        );
        expect(far.clearedVia).toBeUndefined();
    });

    it('orders by severity then newest-first (vehicle_stuck as depth)', () => {
        const facts = routeFacts(
            'Start',
            'End',
            [
                report({ landmark: 'At1_5', hazard: 'waterlogging', depth: 'ankle', lastConfirmedAt: T0 }),
                report({ landmark: 'At1_5', hazard: 'fallen_wire', depth: undefined, lastConfirmedAt: T0 - 5 * 60_000, callerIds: ['a', 'b'] }),
                report({ landmark: 'At1_5', hazard: 'waterlogging', depth: 'waist', lastConfirmedAt: T0 - 60_000 }),
                report({ landmark: 'At1_5', hazard: 'waterlogging', depth: 'vehicle_stuck', lastConfirmedAt: T0 - 60_000 }),
            ],
            T0,
            lookup,
        );
        expect(facts.hazards.map((h) => h.hazard)).toEqual([
            'fallen_wire',
            'waterlogging',
            'waterlogging',
            'waterlogging',
        ]);
        expect(facts.hazards[1].depth).toBe('vehicle_stuck');
        expect(facts.hazards[2].depth).toBe('waist');
        expect(facts.hazards[3].depth).toBe('ankle');
    });

    it('reports whole-minute ages (ageMin) and confirmation flags', () => {
        const facts = routeFacts(
            'Start',
            'End',
            [report({ landmark: 'At1_5', lastConfirmedAt: T0 - 125_000, callerIds: ['a', 'b'] })],
            T0,
            lookup,
        );
        expect(facts.hazards[0].ageMin).toBe(2);
        expect(facts.hazards[0].confirmed).toBe(true);
    });

    it('sets noReports for an empty hazard list', () => {
        const facts = routeFacts('Start', 'End', [], T0, lookup);
        expect(facts.hazards).toEqual([]);
        expect(facts.noReports).toBe(true);
    });

    it('returns empty noReports when an endpoint landmark is unknown', () => {
        const facts = routeFacts('Nowhere', 'End', [], T0, lookup);
        expect(facts.hazards).toEqual([]);
        expect(facts.noReports).toBe(true);
    });
});

describe('routeFacts with the real landmark table', () => {
    it('finds seeded hazards on the Udhna Darwaja → Surat Railway Station route', () => {
        const facts = routeFacts(
            'Udhna Darwaja',
            'Surat Railway Station',
            [
                report({ landmark: 'Udhna Darwaja', depth: 'knee', callerIds: ['a', 'b'] }),
                report({ landmark: 'Majura Gate', depth: 'waist', lastConfirmedAt: T0 - 60_000 }),
            ],
            T0,
        );
        expect(facts.noReports).toBe(false);
        expect(facts.hazards.length).toBe(2);
        expect(facts.hazards[0].landmark).toBe('Majura Gate');
    });
});
