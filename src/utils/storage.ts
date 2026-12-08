import { CareerStats, GameSettings, TournamentState } from '../types/cricket';

const KEYS = {
  SETTINGS: 'cwcc_settings_v1',
  TOURNAMENT: 'cwcc_tournament_v1',
  CAREER: 'cwcc_career_v1',
};

const IDB_NAME = 'cwcc_offline_db';
const IDB_STORE = 'kv_store';

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  voiceEnabled: true,
  voiceLanguage: 'en',
  ambienceEnabled: true,
  volume: 0.75,
  defaultOvers: 5,
  defaultTimeOfDay: 'night',
  difficulty: 'pro',
  cameraAngle: 'bowler',
  showKeyGuides: true,
  tutorialSeen: false,
  preferredTeamId: 'india',
  customTeamName: '',
  customShirtName: '',
  ballColor: 'red_leather',
  batStyle: 'english_willow',
  defaultStadiumId: 'emerald_royal',
};

export const DEFAULT_CAREER: CareerStats = {
  matchesPlayed: 0,
  matchesWon: 0,
  worldCupsWon: 0,
  totalRunsScored: 0,
  totalSixes: 0,
  totalWicketsTaken: 0,
  highScoreInnings: 0,
};

function openIDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbWrite(key: string, value: unknown): Promise<void> {
  const db = await openIDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      if (value === null) store.delete(key);
      else store.put(value, key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function idbRead<T>(key: string): Promise<T | null> {
  const db = await openIDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as T) ?? null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<T>;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): boolean {
  let ok = false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    ok = true;
  } catch {
    ok = false;
  }
  void idbWrite(key, value);
  return ok;
}

export function loadSettings(): GameSettings {
  return safeRead<GameSettings>(KEYS.SETTINGS, DEFAULT_SETTINGS);
}

export function saveSettings(settings: GameSettings): boolean {
  return safeWrite(KEYS.SETTINGS, settings);
}

export function loadTournament(): TournamentState | null {
  try {
    const raw = window.localStorage.getItem(KEYS.TOURNAMENT);
    if (!raw) return null;
    return JSON.parse(raw) as TournamentState;
  } catch {
    return null;
  }
}

export function saveTournament(tournament: TournamentState | null): boolean {
  try {
    if (!tournament) {
      window.localStorage.removeItem(KEYS.TOURNAMENT);
      void idbWrite(KEYS.TOURNAMENT, null);
      return true;
    }
    return safeWrite(KEYS.TOURNAMENT, tournament);
  } catch {
    return false;
  }
}

export function loadCareerStats(): CareerStats {
  return safeRead<CareerStats>(KEYS.CAREER, DEFAULT_CAREER);
}

export function saveCareerStats(stats: CareerStats): boolean {
  return safeWrite(KEYS.CAREER, stats);
}

// Hydrate from IndexedDB if localStorage was cleared by browser while IDB survived
export async function hydrateFromIndexedDB(): Promise<{
  settings?: GameSettings;
  tournament?: TournamentState | null;
  career?: CareerStats;
}> {
  const result: {
    settings?: GameSettings;
    tournament?: TournamentState | null;
    career?: CareerStats;
  } = {};

  if (!window.localStorage.getItem(KEYS.SETTINGS)) {
    const s = await idbRead<GameSettings>(KEYS.SETTINGS);
    if (s) {
      try {
        window.localStorage.setItem(KEYS.SETTINGS, JSON.stringify(s));
      } catch {}
      result.settings = { ...DEFAULT_SETTINGS, ...s };
    }
  }

  if (!window.localStorage.getItem(KEYS.TOURNAMENT)) {
    const t = await idbRead<TournamentState>(KEYS.TOURNAMENT);
    if (t) {
      try {
        window.localStorage.setItem(KEYS.TOURNAMENT, JSON.stringify(t));
      } catch {}
      result.tournament = t;
    }
  }

  if (!window.localStorage.getItem(KEYS.CAREER)) {
    const c = await idbRead<CareerStats>(KEYS.CAREER);
    if (c) {
      try {
        window.localStorage.setItem(KEYS.CAREER, JSON.stringify(c));
      } catch {}
      result.career = { ...DEFAULT_CAREER, ...c };
    }
  }

  return result;
}
