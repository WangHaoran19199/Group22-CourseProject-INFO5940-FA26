import type { HabitId } from '../../shared/pet';

export const COURSE = Object.freeze({ length: 300, snack: 90, 'scratching-post': 165, zzz: 225 });
export const KINDS = ['habit-start','habit-end','cheer-accepted','boost-start','boost-end','pass','finish'] as const;
export type Racer = { id: string; name: string; habits: readonly HabitId[] };
export interface RaceSetup {
  raceId: string;
  playerId: string;
  racers: readonly Racer[];
  course: typeof COURSE;
  seed: number;
}
export type RaceBrief = Omit<RaceSetup, 'seed'> & { possibleEvents: typeof KINDS };
export type TimedInput = { raceId: string; racerId: string; atMs: number; kind: 'cheer' };
export type Effect = { kind: HabitId | 'cheer-boost'; startSeq: number; targetId?: string };
type End = { startSeq: number; reason: 'elapsed' | 'finish' };
export type Fact =
  | { kind: 'habit-start'; habit: HabitId; cue?: 'snack'|'scratching-post'|'zzz'; targetId?: string }
  | ({ kind: 'habit-end'; habit: HabitId } & End)
  | { kind: 'cheer-accepted'; queued: boolean }
  | { kind: 'boost-start'; cheerSeq: number }
  | ({ kind: 'boost-end' } & End)
  | { kind: 'pass'; passedId: string; place: number; passedPlace: number }
  | { kind: 'finish'; place: number; tiebreak: boolean };
export type RaceEvent = Readonly<Fact & { raceId: string; racerId: string; seq: number; atMs: number }>;
export interface RaceSnapshot {
  raceId: string;
  timeMs: number;
  phase: 'racing' | 'finished';
  racers: readonly { id: string; distance: number; effect: Effect | null }[];
  standings: readonly string[];
  cheer: 'available'|'queued'|'active'|'spent'|'expired';
}
export type RaceUpdate = { snapshot: RaceSnapshot; events: readonly RaceEvent[] };
export type Place = { id: string; name: string; atMs: number; place: number; tiebreak: boolean };
export type FinishRecord = { raceId: string; ranking: readonly Place[]; events: readonly RaceEvent[] };

export function cheerEvidence(events: readonly RaceEvent[]) {
  const press = events.find(e => e.kind === 'cheer-accepted');
  if (!press) return 'unused';
  const start = events.find(e => e.kind === 'boost-start' && e.cheerSeq === press.seq);
  if (!start) return 'no-boost';
  return events.some(e => e.kind === 'boost-end' && e.startSeq === start.seq && e.reason === 'finish')
    ? 'clipped' : 'boosted';
}
