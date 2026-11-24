import { statusOf } from './store';
import type { Report } from './types';

export interface FreshnessResult {
    count: number;
    landmarks: string[];
}

// TODO(team-decision): Item 4 — confirm whether freshness(reports, landmarks, now) should include or exclude cleared reports; see docs/HANDOFF.md.
/**
 * Count distinct landmarks from the supplied list that have at least one fresh (non-expired, non-cleared) report.
 */
export function freshness(
    reports: Report[],
    landmarks: string[],
    now: number = Date.now(),
): FreshnessResult {
    const allowed = new Set(landmarks);
    const seen = new Set<string>();
    for (const r of reports) {
        if (!allowed.has(r.landmark)) continue;
        const s = statusOf(r, now);
        if (s === 'unconfirmed' || s === 'confirmed') {
            seen.add(r.landmark);
        }
    }
    const list = [...seen];
    return { count: list.length, landmarks: list };
}
