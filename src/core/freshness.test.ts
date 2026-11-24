import { describe, expect, it } from 'vitest';
import { freshness } from './freshness';
import { EXPIRY_MS } from './store';
import type { Report } from './types';

const T0 = 1_700_000_000_000;

function makeReport(over: Partial<Report> = {}): Report {
    return {
        id: 'r1',
        landmark: 'Udhna Station',
        hazard: 'waterlogging',
        callerIds: ['c1'],
        createdAt: T0,
        lastConfirmedAt: T0,
        ...over,
    };
}

describe('freshness', () => {
    it('counts reports only for landmarks in the supplied list', () => {
        const rep = makeReport({ landmark: 'Udhna Station' });
        expect(freshness([rep], ['Udhna Station'], T0)).toEqual({
            count: 1,
            landmarks: ['Udhna Station'],
        });
        expect(freshness([rep], ['Varachha'], T0)).toEqual({
            count: 0,
            landmarks: [],
        });
    });

    it('deduplicates multiple reports at the same landmark', () => {
        const res = freshness(
            [
                makeReport({ id: 'r1', landmark: 'Udhna Station', hazard: 'waterlogging' }),
                makeReport({ id: 'r2', landmark: 'Udhna Station', hazard: 'fallen_wire' }),
                makeReport({ id: 'r3', landmark: 'Majura Gate', hazard: 'open_manhole' }),
            ],
            ['Udhna Station', 'Majura Gate'],
            T0,
        );
        expect(res).toEqual({
            count: 2,
            landmarks: ['Udhna Station', 'Majura Gate'],
        });
    });

    it('treats EXPIRY_MS - 1 as fresh and exactly 30 minutes as expired', () => {
        const reports = [makeReport({ id: 'r1', landmark: 'Udhna Station', lastConfirmedAt: T0 })];
        expect(freshness(reports, ['Udhna Station'], T0 + EXPIRY_MS - 1)).toEqual({
            count: 1,
            landmarks: ['Udhna Station'],
        });
        expect(freshness(reports, ['Udhna Station'], T0 + EXPIRY_MS)).toEqual({
            count: 0,
            landmarks: [],
        });
    });

    it('returns empty result for empty inputs', () => {
        expect(freshness([], ['Udhna Station'], T0)).toEqual({ count: 0, landmarks: [] });
        expect(freshness([makeReport()], [], T0)).toEqual({ count: 0, landmarks: [] });
    });

    // Documents current cleared-report exclusion pending team decision in docs/HANDOFF.md.
    it('excludes cleared reports under current semantics (pending team decision)', () => {
        const reports = [makeReport({ id: 'r2', landmark: 'Athwa Gate', clearedAt: T0 })];
        expect(freshness(reports, ['Athwa Gate'], T0 + 60_000)).toEqual({
            count: 0,
            landmarks: [],
        });
    });
});
