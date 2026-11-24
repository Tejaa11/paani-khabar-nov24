import { statusOf } from './store';
import type { Report } from './types';

// TODO(team-decision): Item 6 — confirm whether freshness(reports, landmarks, now) should include or exclude cleared reports.
/**
 * Count distinct landmarks with at least one fresh (non-expired, non-cleared) report.
 */
export function freshLandmarkCount(reports: Report[], now: number = Date.now()): number {
    const seen = new Set<string>();
    for (const r of reports) {
        const s = statusOf(r, now);
        if (s === 'unconfirmed' || s === 'confirmed') {
            seen.add(r.landmark);
        }
    }
    return seen.size;
}
