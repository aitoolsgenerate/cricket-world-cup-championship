export type ShotType = 'DEFEND' | 'DRIVE' | 'LOFT' | 'CUT' | 'PULL';
export type BowlPace = 'FAST' | 'MEDIUM' | 'SPIN';
export type BowlVariation = 'STOCK' | 'SWING' | 'YORKER' | 'BOUNCER' | 'GOOGLY';
export type MatchTime = 'day' | 'night';
export type CameraAngle = 'bowler' | 'batter';
export type Difficulty = 'beginner' | 'pro' | 'world_class';
export type OversOption = 2 | 5 | 10 | 20 | 50;
export type MatchFormat = 'world_cup' | 'odi_50' | 't20' | 'test';
export type VoiceLanguage = 'en' | 'ur';
export type BallColorId =
  | 'red_leather'
  | 'white_odi'
  | 'pink_test'
  | 'gold_trophy'
  | 'neon_lime'
  | 'sky_blue';
export type BatStyleId =
  | 'english_willow'
  | 'flame_striker'
  | 'royal_gold'
  | 'carbon_beast'
  | 'emerald_thunder';

export type GameMode = 'quick' | 'tournament' | 'practice';

export type ScreenRoute =
  | 'title'
  | 'quick_setup'
  | 'tournament_hub'
  | 'practice_setup'
  | 'toss'
  | 'match'
  | 'innings_break'
  | 'result'
  | 'settings';

export type EmblemKind =
  | 'chakra'
  | 'crescent'
  | 'southern_star'
  | 'crown'
  | 'fern'
  | 'protea'
  | 'lion'
  | 'trident'
  | 'tiger'
  | 'peak'
  | 'shamrock'
  | 'bird';

export interface Player {
  id: string;
  name: string;
  role: 'BAT' | 'ALL' | 'WK' | 'BOWL';
  battingHand: 'R' | 'L';
  bowlingPace: BowlPace;
  batRating: number;
  bowlRating: number;
}

export interface Team {
  id: string;
  name: string;
  shortCode: string;
  region: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  emblem: EmblemKind;
  batRating: number;
  bowlRating: number;
  fieldRating: number;
  players: Player[];
}

export interface BatterStats {
  playerId: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissalText: string;
}

export interface BowlerStats {
  playerId: string;
  name: string;
  ballsBowled: number;
  runsConceded: number;
  wickets: number;
  pace: BowlPace;
}

export interface BallEventRecord {
  overNumber: number;
  ballInOver: number;
  runs: number;
  isWicket: boolean;
  isBoundaryFour: boolean;
  isBoundarySix: boolean;
  isWide: boolean;
  isNoBall: boolean;
  label: string;
  commentary: string;
}

export interface InningsState {
  battingTeamId: string;
  bowlingTeamId: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  maxBalls: number;
  extras: number;
  strikerIdx: number;
  nonStrikerIdx: number;
  nextBatterIdx: number;
  currentBowlerIdx: number;
  thisOver: string[];
  ballLog: BallEventRecord[];
  batterStats: Record<string, BatterStats>;
  bowlerStats: Record<string, BowlerStats>;
  freeHitNext: boolean;
}

export interface MatchConfig {
  mode: GameMode;
  format?: MatchFormat;
  userTeamId: string;
  opponentTeamId: string;
  overs: OversOption;
  timeOfDay: MatchTime;
  difficulty: Difficulty;
  stadiumId?: string;
  customTeamName?: string;
  customShirtName?: string;
  ballColor?: BallColorId;
  batStyle?: BatStyleId;
  practiceBowlerPace?: BowlPace;
  tournamentStage?: 'group' | 'quarter' | 'semi' | 'final';
  tournamentMatchId?: string;
}

export interface MatchSession {
  config: MatchConfig;
  tossWinnerId: string;
  userBatsFirst: boolean;
  currentInningsIndex: 0 | 1;
  innings: [InningsState, InningsState | null];
  winnerTeamId: string | null;
  resultSummary: string;
  manOfTheMatch: {
    name: string;
    teamCode: string;
    summary: string;
  } | null;
}

export interface GroupStanding {
  teamId: string;
  group: 'A' | 'B';
  played: number;
  won: number;
  lost: number;
  tied: number;
  runsFor: number;
  ballsFaced: number;
  runsAgainst: number;
  ballsBowled: number;
  points: number;
}

export interface TournamentFixture {
  id: string;
  stage: 'group' | 'quarter' | 'semi' | 'final';
  group?: 'A' | 'B';
  round: number;
  teamAId: string;
  teamBId: string;
  played: boolean;
  winnerId?: string;
  summary?: string;
}

export interface TournamentState {
  id: string;
  userTeamId: string;
  overs: OversOption;
  timeOfDay: MatchTime;
  difficulty: Difficulty;
  stage: 'group' | 'quarter' | 'semi' | 'final' | 'completed';
  standings: GroupStanding[];
  fixtures: TournamentFixture[];
  championTeamId?: string;
  updatedAt: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  voiceEnabled: boolean;
  voiceLanguage: VoiceLanguage;
  ambienceEnabled: boolean;
  volume: number;
  defaultOvers: OversOption;
  defaultTimeOfDay: MatchTime;
  difficulty: Difficulty;
  cameraAngle: CameraAngle;
  showKeyGuides: boolean;
  tutorialSeen: boolean;
  preferredTeamId: string;
  customTeamName: string;
  customShirtName: string;
  ballColor: BallColorId;
  batStyle: BatStyleId;
  defaultStadiumId: string;
}

export interface CareerStats {
  matchesPlayed: number;
  matchesWon: number;
  worldCupsWon: number;
  totalRunsScored: number;
  totalSixes: number;
  totalWicketsTaken: number;
  highScoreInnings: number;
}

export interface PracticeStats {
  ballsFaced: number;
  runsScored: number;
  fours: number;
  sixes: number;
  sweetSpotHits: number;
  streak: number;
  bestStreak: number;
  lastFeedback: string;
}
