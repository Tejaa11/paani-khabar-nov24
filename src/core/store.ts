import type { Depth, Hazard, Report, Status } from './types';

export type { Report };

export const EXPIRY_MS = 30 * 60 * 1000;
const STORAGE_KEY = 'parth.reports.v1';

const VALID_HAZARDS = new Set<Hazard>([
    'waterlogging',
    'flooded_underpass',
    'open_manhole',
    'fallen_wire',
    'blocked_drain',
]);

const VALID_DEPTHS = new Set<Depth>(['ankle', 'knee', 'waist', 'vehicle_stuck']);

export interface AddReportInput {
    landmark: string;
    hazard: Hazard;
    depth?: Depth;
    callerId: string;
}

let reports: Report[] = [];
let seq = 0;

function getStorage(): Storage | undefined {
    try {
        return (globalThis as { localStorage?: Storage }).localStorage;
    } catch {
        return undefined;
    }
}

function isValidReport(raw: unknown): raw is Report {
    if (!raw || typeof raw !== 'object') return false;
    const r = raw as Record<string, unknown>;
    if (typeof r.id !== 'string' || !r.id) return false;
    if (typeof r.landmark !== 'string' || !r.landmark) return false;
    if (typeof r.hazard !== 'string' || !VALID_HAZARDS.has(r.hazard as Hazard)) return false;
    if (r.depth !== undefined && (typeof r.depth !== 'string' || !VALID_DEPTHS.has(r.depth as Depth))) {
        return false;
    }
    if (!Array.isArray(r.callerIds) || !r.callerIds.every((c) => typeof c === 'string')) return false;
    if (typeof r.createdAt !== 'number' || !Number.isFinite(r.createdAt)) return false;
    if (typeof r.lastConfirmedAt !== 'number' || !Number.isFinite(r.lastConfirmedAt)) return false;
    if (r.clearedAt !== undefined && (typeof r.clearedAt !== 'number' || !Number.isFinite(r.clearedAt))) {
        return false;
    }
    return true;
}

export function statusOf(report: Report, now: number = Date.now()): Status {
    const reference = Math.max(report.lastConfirmedAt, report.clearedAt ?? -Infinity);
    if (now - reference >= EXPIRY_MS) return 'expired';
    if (report.clearedAt !== undefined) return 'cleared';
    if (report.callerIds.length >= 2) return 'confirmed';
    return 'unconfirmed';
}

export function isExpired(report: Report, now: number = Date.now()): boolean {
    return statusOf(report, now) === 'expired';
}

export function allReports(): Report[] {
    return [...reports];
}

export function activeReports(now: number = Date.now()): Report[] {
    return reports.filter((r) => {
        const s = statusOf(r, now);
        return s === 'unconfirmed' || s === 'confirmed';
    });
}

export function save(): void {
    try {
        const storage = getStorage();
        storage?.setItem(STORAGE_KEY, JSON.stringify(reports));
    } catch {
        // Swallow storage errors (e.g. blocked or quota exceeded).
    }
}

export function load(): Report[] {
    try {
        const storage = getStorage();
        const raw = storage?.getItem(STORAGE_KEY);
        if (!raw) {
            reports = [];
            return [];
        }
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
            reports = [];
            return [];
        }
        const loaded: Report[] = [];
        for (const item of parsed) {
            if (!isValidReport(item)) continue;
            const dedupedCallers = [...new Set(item.callerIds)];
            loaded.push({
                ...item,
                callerIds: dedupedCallers,
            });
        }
        reports = loaded;
        return [...reports];
    } catch {
        reports = [];
        return [];
    }
}

export function addReport(input: AddReportInput, now: number = Date.now()): Report {
    const existing = reports.find((r) => {
        if (r.landmark !== input.landmark || r.hazard !== input.hazard) return false;
        const s = statusOf(r, now);
        return s !== 'expired' && s !== 'cleared';
    });

    if (existing) {
        if (!existing.callerIds.includes(input.callerId)) {
            existing.callerIds.push(input.callerId);
        }
        existing.lastConfirmedAt = now;
        if (input.depth !== undefined) {
            existing.depth = input.depth;
        }
        save();
        return existing;
    }

    const created: Report = {
        id: `r-${++seq}-${now}`,
        landmark: input.landmark,
        hazard: input.hazard,
        ...(input.depth !== undefined ? { depth: input.depth } : {}),
        callerIds: [input.callerId],
        createdAt: now,
        lastConfirmedAt: now,
    };
    reports.push(created);
    save();
    return created;
}

export function confirmReport(
    id: string,
    callerId: string,
    now: number = Date.now(),
): Report | undefined {
    const target = reports.find((r) => r.id === id);
    if (!target) return undefined;
    if (!target.callerIds.includes(callerId)) {
        target.callerIds.push(callerId);
    }
    target.lastConfirmedAt = now;
    save();
    return target;
}

export function reconfirm(id: string, now: number = Date.now()): Report | undefined {
    const target = reports.find((r) => r.id === id);
    if (!target) return undefined;
    // Keep clearedAt intact if already cleared: the report stays cleared, but its evidence is refreshed.
    target.lastConfirmedAt = now;
    save();
    return target;
}

export function markCleared(id: string, now: number = Date.now()): Report | undefined {
    const target = reports.find((r) => r.id === id);
    if (!target) return undefined;
    target.clearedAt = now;
    save();
    return target;
}

export function seed(now: number = Date.now()): void {
    const seeds: Report[] = [
        {
            id: 'seed-udhna-darwaja',
            landmark: 'Udhna Darwaja',
            hazard: 'waterlogging',
            depth: 'knee',
            callerIds: ['seed-1', 'seed-2'],
            createdAt: now - 8 * 60 * 1000,
            lastConfirmedAt: now - 8 * 60 * 1000,
        },
        {
            id: 'seed-majura-gate',
            landmark: 'Majura Gate',
            hazard: 'waterlogging',
            depth: 'waist',
            callerIds: ['seed-3'],
            createdAt: now - 15 * 60 * 1000,
            lastConfirmedAt: now - 15 * 60 * 1000,
        },
        {
            id: 'seed-athwa-gate',
            landmark: 'Athwa Gate',
            hazard: 'waterlogging',
            depth: 'ankle',
            callerIds: ['seed-4'],
            createdAt: now - 25 * 60 * 1000,
            lastConfirmedAt: now - 25 * 60 * 1000,
            clearedAt: now - 5 * 60 * 1000,
        },
    ];

    let changed = false;
    for (const s of seeds) {
        if (!reports.some((r) => r.id === s.id)) {
            reports.push(s);
            changed = true;
        }
    }
    if (changed) save();
}
