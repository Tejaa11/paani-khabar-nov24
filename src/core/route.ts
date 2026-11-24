import { getLandmark } from './landmarks';
import { statusOf } from './store';
import type { Depth, Hazard, HazardFact, Landmark, Report, RouteFacts } from './types';

export interface Point {
    lat: number;
    lng: number;
}

export type LandmarkLookup = (name: string) => Landmark | undefined;

export const HAZARD_RADIUS_KM = 1.5;
export const CLEARED_RADIUS_KM = 3;
// Float-safe tolerance only (1 mm). Do NOT widen: the requirement is a strict 1.5 km.
const EPS = 1e-6;

function toLocalKm(origin: Point, p: Point): { x: number; y: number } {
    const latRad = (origin.lat * Math.PI) / 180;
    return {
        x: (p.lng - origin.lng) * Math.cos(latRad) * 111.32,
        y: (p.lat - origin.lat) * 110.57,
    };
}

export function distPointToSegment(p: Point, a: Point, b: Point): number {
    const A = { x: 0, y: 0 };
    const B = toLocalKm(a, b);
    const P = toLocalKm(a, p);

    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const len2 = dx * dx + dy * dy;

    if (len2 === 0) return Math.hypot(P.x - A.x, P.y - A.y);

    const t = Math.max(0, Math.min(1, ((P.x - A.x) * dx + (P.y - A.y) * dy) / len2));
    const cx = A.x + t * dx;
    const cy = A.y + t * dy;
    return Math.hypot(P.x - cx, P.y - cy);
}

function severityOf(hazard: Hazard, depth?: Depth): number {
    if (
        hazard === 'fallen_wire' ||
        hazard === 'open_manhole' ||
        hazard === 'flooded_underpass' ||
        hazard === 'blocked_drain'
    ) {
        return 0;
    }
    if (depth === 'vehicle_stuck') return 1;
    if (depth === 'waist') return 2;
    if (depth === 'knee') return 3;
    if (depth === 'ankle') return 4;
    return 5;
}

export function routeFacts(
    start: string | undefined,
    end: string | undefined,
    reports: Report[],
    now: number = Date.now(),
    lookup: LandmarkLookup = getLandmark,
): RouteFacts {
    const s = start ? lookup(start) : undefined;
    const e = end ? lookup(end) : undefined;

    if (!s || !e) {
        return {
            hazards: [],
            noReports: true,
        };
    }

    const a: Point = { lat: s.lat, lng: s.lng };
    const b: Point = { lat: e.lat, lng: e.lng };

    const hazards: { fact: HazardFact; severity: number; at: number }[] = [];
    let bestCleared: { landmark: string; ageMin: number; clearedAt: number } | undefined;

    for (const report of reports) {
        const lm = lookup(report.landmark);
        if (!lm) continue;

        const distance = distPointToSegment({ lat: lm.lat, lng: lm.lng }, a, b);
        const status = statusOf(report, now);

        if (status === 'expired') continue;

        if (status === 'cleared') {
            if (distance <= CLEARED_RADIUS_KM + EPS && report.clearedAt !== undefined) {
                if (!bestCleared || report.clearedAt > bestCleared.clearedAt) {
                    bestCleared = {
                        landmark: report.landmark,
                        ageMin: Math.floor((now - report.clearedAt) / 60000),
                        clearedAt: report.clearedAt,
                    };
                }
            }
            continue;
        }

        if (distance > HAZARD_RADIUS_KM + EPS) continue;

        hazards.push({
            fact: {
                landmark: report.landmark,
                hazard: report.hazard,
                depth: report.depth,
                ageMin: Math.floor((now - report.lastConfirmedAt) / 60000),
                confirmed: status === 'confirmed',
            },
            severity: severityOf(report.hazard, report.depth),
            at: report.lastConfirmedAt,
        });
    }

    hazards.sort((x, y) => x.severity - y.severity || y.at - x.at);

    return {
        hazards: hazards.map((h) => h.fact),
        ...(bestCleared
            ? { clearedVia: { landmark: bestCleared.landmark, ageMin: bestCleared.ageMin } }
            : {}),
        noReports: hazards.length === 0,
    };
}
