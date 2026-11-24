// src/core/types.ts  (shared contract for Tejas, Parth and Mayank)

export type Lang = "gu" | "hi" | "en";

export type Intent = "report" | "ask" | "yes" | "no" | "other";

export type Hazard =
  | "waterlogging" | "flooded_underpass" | "open_manhole"
  | "fallen_wire" | "blocked_drain";

export type Depth = "ankle" | "knee" | "waist" | "vehicle_stuck";

export interface Parsed {
  intent: Intent;
  language: Lang;
  landmark?: string;        // canonical landmark name
  destination?: string;     // for "ask": the end of the route
  hazard?: Hazard;
  depth?: Depth;
  confidence: number;       // 0 to 1
  candidates?: string[];    // up to 3 closest landmark names when unsure
}

export interface Landmark { name: string; lat: number; lng: number; }

export interface Report {
  id: string;
  landmark: string;
  hazard: Hazard;
  depth?: Depth;
  callerIds: string[];      // distinct callers who reported or confirmed
  createdAt: number;        // ms since epoch
  lastConfirmedAt: number;  // ms since epoch
  clearedAt?: number;       // set when a callback answer was "no"
}

export type Status = "unconfirmed" | "confirmed" | "cleared" | "expired";

export interface HazardFact {
  landmark: string; hazard: Hazard; depth?: Depth;
  ageMin: number; confirmed: boolean;
}

export interface RouteFacts {
  hazards: HazardFact[];                              // sorted by severity, then newest
  clearedVia?: { landmark: string; ageMin: number };  // evidence for an alternative
  noReports: boolean;
}
// ---- call flow ----

export type FlowStateName =
  | "greeting" | "awaitIntent" | "collectReport" | "readBack" | "awaitConfirm"
  | "offerCallback" | "collectRoute" | "answered" | "goodbye";

export type PhraseKey =
  | "greeting" | "didnt_catch" | "ask_landmark" | "ask_hazard" | "ask_depth"
  | "read_back" | "thanks_logged" | "offer_callback" | "callback_prompt"
  | "ask_start" | "ask_destination" | "pick_candidate" | "silence_reprompt"
  | "wire_warning" | "answer" | "goodbye";

export interface Say { key: PhraseKey; params?: Record<string, string | number>; }

export interface FlowCtx {
  callerId: string; lang: Lang;
  draft?: { landmark?: string; hazard?: Hazard; depth?: Depth };
  start?: string; destination?: string;
  lowConfidenceCount: number; yesNoUnclearCount: number; silenceCount: number;
}

export type FlowInput = Parsed | { silence: true };

export type Effect =
  | { type: "addReport"; landmark: string; hazard: Hazard; depth?: Depth }
  | { type: "scheduleCallback"; landmark: string }
  | { type: "endCall" };

export interface FlowDeps {
  answerRoute(start: string | undefined, destination: string, lang: Lang): string;
}

export interface FlowResult {
  next: FlowStateName; say: Say; ctx: FlowCtx; effects: Effect[];
}
