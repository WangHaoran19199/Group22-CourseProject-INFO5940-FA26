import { isHabitId, LIMITS, MOTION_STYLES, type ConfirmedPet, type MotionStyle } from '../../shared/pet';
import { COURSE, KINDS, type FinishRecord, type RaceBrief, type RaceEvent, type Racer,
  type RaceSetup, type RaceUpdate } from '../engine/types';
import { findExample } from '../pet/examples';

export type Roster = {
  setup: RaceSetup;
  art: Record<string, { url: string; motion: MotionStyle }>;
};

const nonempty = (value: unknown): value is string => typeof value === 'string' && !!value.trim();

export function validateSetup(setup: RaceSetup): void {
  const { raceId, playerId, racers, course, seed } = setup;
  if (!nonempty(raceId) || !Number.isSafeInteger(seed) ||
      !Array.isArray(racers) || racers.length !== 3 ||
      !Object.entries(COURSE).every(([key, value]) => course[key as keyof typeof COURSE] === value)) {
    throw new Error('Invalid race setup');
  }
  const ids = new Set<string>();
  for (const { id, name, habits } of racers) {
    if (!nonempty(id) || ids.has(id) || !nonempty(name) || name.length > LIMITS.maxNameChars ||
        !Array.isArray(habits) || habits.length > LIMITS.maxHabits ||
        new Set(habits).size !== habits.length || ![...habits].every(isHabitId)) {
      throw new Error('Invalid racer');
    }
    ids.add(id);
  }
  if (!ids.has(playerId)) throw new Error('Missing player');
}

function copyRacer({ id, name, habits }: Racer): Racer {
  return { id, name, habits: [...habits] };
}

export function makeRoster(pet: ConfirmedPet, exampleId: string | undefined, raceId: string, seed: number): Roster {
  const biscuit = findExample('example-dog')!;
  const pepper = findExample('example-cat')!;
  const hoot = findExample('example-owl')!;
  const rival = (example: typeof pepper) =>
    example.id === exampleId || example.sprite.imageDataUrl === pet.sprite.imageDataUrl ? biscuit : example;
  const lanes = [['p', rival(pepper)], ['you', pet], ['h', rival(hoot)]] as const;
  const art: Roster['art'] = {};
  const racers = lanes.map(([id, { card, sprite }]) => {
    const url = sprite.imageDataUrl;
    const motion = id === 'you' ? pet.card.motion : 'walk';
    // The browser checks actual decoding during preparation, before Go.
    if (!/^data:image\/(?:png|svg\+xml)(?:;[^,]*)?,.+/i.test(url) || !MOTION_STYLES.includes(motion)) {
      throw new Error('Invalid race artwork');
    }
    art[id] = { url, motion };
    return Object.freeze({ id, name: card.name, habits: Object.freeze([...card.habits]) });
  });
  if (new Set(Object.values(art).map(item => item.url)).size !== 3) throw new Error('Duplicate race artwork');
  const setup = Object.freeze({ raceId, playerId: 'you', seed, racers: Object.freeze(racers), course: COURSE });
  validateSetup(setup);
  return { setup, art };
}

// Commentary receives independent copies of only the agreed public fields.
export function brief(setup: RaceSetup): RaceBrief {
  validateSetup(setup);
  return {
    raceId: setup.raceId, playerId: setup.playerId, racers: setup.racers.map(copyRacer),
    course: { ...COURSE }, possibleEvents: [...KINDS],
  };
}

function publicEvent(event: RaceEvent): RaceEvent {
  const { raceId, racerId, seq, atMs, kind } = event;
  const base = { raceId, racerId, seq, atMs };
  switch (kind) {
    case 'habit-start':
      return { ...base, kind, habit: event.habit,
        ...(event.cue === undefined ? {} : { cue: event.cue }),
        ...(event.targetId === undefined ? {} : { targetId: event.targetId }) };
    case 'habit-end':
      return { ...base, kind, habit: event.habit, startSeq: event.startSeq, reason: event.reason };
    case 'cheer-accepted':
      return { ...base, kind, queued: event.queued };
    case 'boost-start':
      return { ...base, kind, cheerSeq: event.cheerSeq };
    case 'boost-end':
      return { ...base, kind, startSeq: event.startSeq, reason: event.reason };
    case 'pass':
      return { ...base, kind, passedId: event.passedId, place: event.place, passedPlace: event.passedPlace };
    case 'finish':
      return { ...base, kind, place: event.place, tiebreak: event.tiebreak };
  }
}

export function publicUpdate({ snapshot, events }: RaceUpdate): RaceUpdate {
  const { raceId, timeMs, phase, racers, standings, cheer } = snapshot;
  return {
    snapshot: {
      raceId, timeMs, phase, cheer, standings: [...standings],
      racers: racers.map(({ id, distance, effect }) => ({
        id, distance,
        effect: effect && {
          kind: effect.kind, startSeq: effect.startSeq,
          ...(effect.targetId === undefined ? {} : { targetId: effect.targetId }),
        },
      })),
    },
    events: events.map(publicEvent),
  };
}

export function publicRecord({ raceId, ranking, events }: FinishRecord): FinishRecord {
  return {
    raceId,
    ranking: ranking.map(({ id, name, atMs, place, tiebreak }) => ({ id, name, atMs, place, tiebreak })),
    events: events.map(publicEvent),
  };
}
