import { beforeEach, describe, expect, it } from 'vitest';
import {
    activeReports,
    addReport,
    allReports,
    confirmReport,
    EXPIRY_MS,
    load,
    markCleared,
    reconfirm,
    save,
    seed,
    statusOf,
} from './store';

class FakeStorage {
    private map = new Map<string, string>();
    getItem(k: string) { return this.map.has(k) ? this.map.get(k)! : null; }
    setItem(k: string, v: string) { this.map.set(k, v); }
    removeItem(k: string) { this.map.delete(k); }
    clear() { this.map.clear(); }
    key(i: number) { return [...this.map.keys()][i] ?? null; }
    get length() { return this.map.size; }
}

const T0 = 1_700_000_000_000;

function withStorage(s: unknown) {
    (globalThis as unknown as { localStorage: unknown }).localStorage = s;
}

beforeEach(() => {
    withStorage(new FakeStorage());
    load();
});

describe('addReport', () => {
    it('stores facts and timestamps', () => {
        const r = addReport(
            { landmark: 'Udhna Station', hazard: 'waterlogging', depth: 'knee', callerId: 'c1' },
            T0,
        );
        expect(r.landmark).toBe('Udhna Station');
        expect(r.hazard).toBe('waterlogging');
        expect(r.depth).toBe('knee');
        expect(r.callerIds).toEqual(['c1']);
        expect(r.createdAt).toBe(T0);
        expect(r.lastConfirmedAt).toBe(T0);
        expect(allReports()).toHaveLength(1);
    });

    it('does not double-count the same caller', () => {
        addReport({ landmark: 'Udhna Station', hazard: 'waterlogging', callerId: 'c1' }, T0);
        addReport({ landmark: 'Udhna Station', hazard: 'waterlogging', callerId: 'c1' }, T0 + 1000);
        const [r] = allReports();
        expect(r.callerIds).toEqual(['c1']);
        expect(statusOf(r, T0 + 1000)).toBe('unconfirmed');
    });

    it('confirms once a second distinct caller reports', () => {
        addReport({ landmark: 'Udhna Station', hazard: 'waterlogging', callerId: 'c1' }, T0);
        addReport({ landmark: 'Udhna Station', hazard: 'waterlogging', callerId: 'c2' }, T0 + 1000);
        const [r] = allReports();
        expect(r.callerIds).toHaveLength(2);
        expect(statusOf(r, T0 + 1000)).toBe('confirmed');
    });

    it('merges duplicate matching reports from different callers', () => {
        addReport({ landmark: 'Majura Gate', hazard: 'waterlogging', callerId: 'c1' }, T0);
        addReport({ landmark: 'Majura Gate', hazard: 'waterlogging', callerId: 'c2' }, T0 + 5000);
        expect(allReports()).toHaveLength(1);
    });

    it('keeps different landmarks or hazards separate', () => {
        addReport({ landmark: 'Majura Gate', hazard: 'waterlogging', callerId: 'c1' }, T0);
        addReport({ landmark: 'Athwa Gate', hazard: 'waterlogging', callerId: 'c1' }, T0);
        addReport({ landmark: 'Majura Gate', hazard: 'fallen_wire', callerId: 'c1' }, T0);
        expect(allReports()).toHaveLength(3);
    });
});

describe('freshness', () => {
    it('expires exactly at 30 minutes', () => {
        addReport({ landmark: 'Adajan', hazard: 'waterlogging', callerId: 'c1' }, T0);
        const [r] = allReports();
        expect(statusOf(r, T0 + EXPIRY_MS - 1)).toBe('unconfirmed');
        expect(statusOf(r, T0 + EXPIRY_MS)).toBe('expired');
        expect(statusOf(r, T0 + EXPIRY_MS + 1)).toBe('expired');
    });

    it('reconfirmation refreshes the timer', () => {
        const r = addReport({ landmark: 'Adajan', hazard: 'waterlogging', callerId: 'c1' }, T0);
        reconfirm(r.id, T0 + 20 * 60 * 1000);
        expect(statusOf(allReports()[0], T0 + 40 * 60 * 1000)).toBe('unconfirmed');
    });

    it('cleared evidence later expires', () => {
        const r = addReport({ landmark: 'Adajan', hazard: 'waterlogging', callerId: 'c1' }, T0);
        markCleared(r.id, T0 + 5 * 60 * 1000);
        const [rep] = allReports();
        expect(statusOf(rep, T0 + 10 * 60 * 1000)).toBe('cleared');
        expect(statusOf(rep, T0 + 40 * 60 * 1000)).toBe('expired');
    });
});

describe('robustness', () => {
    it('ignores unknown ids', () => {
        addReport({ landmark: 'Adajan', hazard: 'waterlogging', callerId: 'c1' }, T0);
        expect(confirmReport('nope', 'c2', T0)).toBeUndefined();
        expect(reconfirm('nope', T0)).toBeUndefined();
        expect(markCleared('nope', T0)).toBeUndefined();
        expect(allReports()).toHaveLength(1);
    });

    it('round-trips through storage', () => {
        addReport({ landmark: 'Adajan', hazard: 'waterlogging', callerId: 'c1' }, T0);
        save();
        load();
        expect(allReports()).toHaveLength(1);
    });

    it('deduplicates callerIds on load', () => {
        const s = (globalThis as unknown as { localStorage: Storage }).localStorage;
        s.setItem(
            'parth.reports.v1',
            JSON.stringify([
                {
                    id: 'r1',
                    landmark: 'Adajan',
                    hazard: 'waterlogging',
                    callerIds: ['c1', 'c1', 'c2', 'c2'],
                    createdAt: T0,
                    lastConfirmedAt: T0,
                },
            ]),
        );
        load();
        expect(allReports()[0].callerIds).toEqual(['c1', 'c2']);
    });

    it('drops records with incomplete or invalid fields on load', () => {
        const s = (globalThis as unknown as { localStorage: Storage }).localStorage;
        s.setItem(
            'parth.reports.v1',
            JSON.stringify([
                { id: 'r1', landmark: 'Adajan', hazard: 'waterlogging', callerIds: ['c1'], createdAt: T0, lastConfirmedAt: T0 },
                { id: 'r2', landmark: 'Majura Gate', hazard: 'nonsense', callerIds: ['c1'], createdAt: T0, lastConfirmedAt: T0 },
                { id: 'r3', landmark: 'Athwa Gate', hazard: 'waterlogging', callerIds: 'not-array', createdAt: T0, lastConfirmedAt: T0 },
                { id: 'r4', hazard: 'waterlogging', callerIds: ['c1'], createdAt: T0, lastConfirmedAt: T0 },
            ]),
        );
        load();
        expect(allReports()).toHaveLength(1);
        expect(allReports()[0].id).toBe('r1');
    });

    it('survives malformed stored data', () => {
        (globalThis as unknown as { localStorage: Storage }).localStorage.setItem(
            'parth.reports.v1',
            '{not json',
        );
        expect(() => load()).not.toThrow();
        expect(allReports()).toEqual([]);
    });

    it('survives unavailable storage', () => {
        withStorage({
            getItem() { throw new Error('blocked'); },
            setItem() { throw new Error('blocked'); },
        });
        expect(() => load()).not.toThrow();
        expect(() => save()).not.toThrow();
        expect(allReports()).toEqual([]);
    });
});

describe('seed', () => {
    it('creates the three required facts with correct ages', () => {
        seed(T0);
        const all = allReports();
        expect(all).toHaveLength(3);

        const udhna = all.find((r) => r.landmark === 'Udhna Darwaja')!;
        expect(udhna.depth).toBe('knee');
        expect(T0 - udhna.lastConfirmedAt).toBe(8 * 60 * 1000);
        expect(udhna.callerIds).toHaveLength(2);
        expect(statusOf(udhna, T0)).toBe('confirmed');

        const majura = all.find((r) => r.landmark === 'Majura Gate')!;
        expect(majura.depth).toBe('waist');
        expect(T0 - majura.lastConfirmedAt).toBe(15 * 60 * 1000);

        const athwa = all.find((r) => r.landmark === 'Athwa Gate')!;
        expect(T0 - athwa.clearedAt!).toBe(5 * 60 * 1000);
        expect(statusOf(athwa, T0)).toBe('cleared');
        expect(activeReports(T0).map((r) => r.landmark)).not.toContain('Athwa Gate');
    });

    it('does not overwrite existing reports', () => {
        addReport({ landmark: 'Varachha', hazard: 'fallen_wire', callerId: 'c1' }, T0);
        seed(T0);
        seed(T0 + 1000); // idempotent
        const lands = allReports().map((r) => r.landmark);
        expect(lands).toContain('Varachha');
        expect(lands).toContain('Udhna Darwaja');
        expect(lands.filter((l) => l === 'Udhna Darwaja')).toHaveLength(1);
    });
});