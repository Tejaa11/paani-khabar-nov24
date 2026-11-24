import { describe, expect, it } from 'vitest';
import { freshLandmarkCount } from './freshness';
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

describe('freshLandmarkCount', () => {
    it('deduplicates multiple reports at the same landmark', () => {
        const count = freshLandmarkCount(
            [
                makeReport({ id: 'r1', landmark: 'Udhna Station', hazard: 'waterlogging' }),
                makeReport({ id: 'r2', landmark: 'Udhna Station', hazard: 'fallen_wire' }),
                makeReport({ id: 'r3', landmark: 'Majura Gate', hazard: 'open_manhole' }),
            ],
            T0,
        );
        expect(count).toBe(2);
    });

    it('excludes cleared and expired reports at the 30-minute boundary', () => {
        const reports = [
            makeReport({ id: 'r1', landmark: 'Udhna Station', lastConfirmedAt: T0 }),
            makeReport({ id: 'r2', landmark: 'Athwa Gate', clearedAt: T0 }),
        ];
        expect(freshLandmarkCount(reports, T0 + EXPIRY_MS - 1)).toBe(1);
        expect(freshLandmarkCount(reports, T0 + EXPIRY_MS)).toBe(0);
    });
});
