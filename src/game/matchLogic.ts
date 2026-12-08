import { getTeamById } from '../data/teams';
import {
  BallEventRecord,
  BatterStats,
  BowlerStats,
  InningsState,
  MatchConfig,
  MatchSession,
} from '../types/cricket';

export function formatOvers(legalBalls: number): string {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function calcRunRate(runs: number, legalBalls: number): string {
  if (legalBalls === 0) return '0.00';
  return ((runs / legalBalls) * 6).toFixed(2);
}

export function createInnings(
  battingTeamId: string,
  bowlingTeamId: string,
  maxOvers: number
): InningsState {
  const batTeam = getTeamById(battingTeamId);
  const bowlTeam = getTeamById(bowlingTeamId);

  const batterStats: Record<string, BatterStats> = {};
  batTeam.players.forEach((p) => {
    batterStats[p.id] = {
      playerId: p.id,
      name: p.name,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      dismissalText: 'not out',
    };
  });

  // Pick bowling rotation from bottom 5 bowlers/all-rounders
  const bowlerStats: Record<string, BowlerStats> = {};
  bowlTeam.players.forEach((p) => {
    bowlerStats[p.id] = {
      playerId: p.id,
      name: p.name,
      ballsBowled: 0,
      runsConceded: 0,
      wickets: 0,
      pace: p.bowlingPace,
    };
  });

  return {
    battingTeamId,
    bowlingTeamId,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    maxBalls: maxOvers * 6,
    extras: 0,
    strikerIdx: 0,
    nonStrikerIdx: 1,
    nextBatterIdx: 2,
    currentBowlerIdx: 10, // Opening fast bowler
    thisOver: [],
    ballLog: [],
    batterStats,
    bowlerStats,
    freeHitNext: false,
  };
}

export function createMatchSession(
  config: MatchConfig,
  tossWinnerId: string,
  userBatsFirst: boolean
): MatchSession {
  const firstBattingId = userBatsFirst ? config.userTeamId : config.opponentTeamId;
  const firstBowlingId = userBatsFirst ? config.opponentTeamId : config.userTeamId;

  return {
    config,
    tossWinnerId,
    userBatsFirst,
    currentInningsIndex: 0,
    innings: [createInnings(firstBattingId, firstBowlingId, config.overs), null],
    winnerTeamId: null,
    resultSummary: '',
    manOfTheMatch: null,
  };
}

export interface BallOutcomeInput {
  runs: number;
  isWicket: boolean;
  dismissalType?: 'BOWLED' | 'CAUGHT' | 'LBW' | 'RUN OUT';
  isWide?: boolean;
  isNoBall?: boolean;
  isFour?: boolean;
  isSix?: boolean;
  commentary: string;
}

export function applyBallOutcome(
  innings: InningsState,
  outcome: BallOutcomeInput,
  targetScore?: number | null
): { nextInnings: InningsState; inningsEnded: boolean; overCompleted: boolean } {
  const batTeam = getTeamById(innings.battingTeamId);
  const bowlTeam = getTeamById(innings.bowlingTeamId);

  const striker = batTeam.players[innings.strikerIdx];
  const bowler = bowlTeam.players[innings.currentBowlerIdx];

  const batterStats = { ...innings.batterStats };
  const bowlerStats = { ...innings.bowlerStats };

  const curBatter = { ...batterStats[striker.id] };
  const curBowler = { ...bowlerStats[bowler.id] };

  const isExtraDelivery = Boolean(outcome.isWide || outcome.isNoBall);
  const runsScored = outcome.runs;
  const totalBallRuns = runsScored + (isExtraDelivery ? 1 : 0);

  let nextLegalBalls = innings.legalBalls + (isExtraDelivery ? 0 : 1);
  let nextRuns = innings.runs + totalBallRuns;
  let nextWickets = innings.wickets;
  let nextExtras = innings.extras + (isExtraDelivery ? 1 : 0);

  // Update batter stats
  if (!outcome.isWide) {
    curBatter.balls += 1;
    curBatter.runs += runsScored;
    if (outcome.isFour) curBatter.fours += 1;
    if (outcome.isSix) curBatter.sixes += 1;
  }

  // Update bowler stats
  curBowler.runsConceded += totalBallRuns;
  if (!isExtraDelivery) {
    curBowler.ballsBowled += 1;
  }

  // Handle wicket (free hit protects against bowled/caught/lbw)
  const canDismiss = !(innings.freeHitNext && outcome.dismissalType !== 'RUN OUT');
  const actualWicket = outcome.isWicket && canDismiss;

  if (actualWicket) {
    nextWickets += 1;
    curBatter.isOut = true;
    const labelMap: Record<string, string> = {
      BOWLED: `b ${bowler.name.split(' ').pop()}`,
      CAUGHT: `c Fielder b ${bowler.name.split(' ').pop()}`,
      LBW: `lbw b ${bowler.name.split(' ').pop()}`,
      'RUN OUT': 'run out',
    };
    curBatter.dismissalText = labelMap[outcome.dismissalType ?? 'BOWLED'] ?? 'out';
    if (outcome.dismissalType !== 'RUN OUT') {
      curBowler.wickets += 1;
    }
  }

  batterStats[striker.id] = curBatter;
  bowlerStats[bowler.id] = curBowler;

  // Ball badge label
  let label = String(runsScored);
  if (outcome.isWide) label = runsScored > 0 ? `${runsScored + 1}WD` : 'WD';
  else if (outcome.isNoBall) label = runsScored > 0 ? `${runsScored + 1}NB` : 'NB';
  else if (actualWicket) label = 'W';
  else if (outcome.isSix) label = '6';
  else if (outcome.isFour) label = '4';

  const overNumber = Math.floor(innings.legalBalls / 6) + 1;
  const ballInOver = (innings.legalBalls % 6) + 1;

  const eventRecord: BallEventRecord = {
    overNumber,
    ballInOver,
    runs: totalBallRuns,
    isWicket: actualWicket,
    isBoundaryFour: Boolean(outcome.isFour),
    isBoundarySix: Boolean(outcome.isSix),
    isWide: Boolean(outcome.isWide),
    isNoBall: Boolean(outcome.isNoBall),
    label,
    commentary: outcome.commentary,
  };

  let nextStrikerIdx = innings.strikerIdx;
  let nextNonStrikerIdx = innings.nonStrikerIdx;
  let nextBatterIdx = innings.nextBatterIdx;

  // Rotate strike on odd bat runs
  if (!actualWicket && runsScored % 2 === 1) {
    const tmp = nextStrikerIdx;
    nextStrikerIdx = nextNonStrikerIdx;
    nextNonStrikerIdx = tmp;
  }

  // Bring new batter if out and wickets < 10
  if (actualWicket && nextWickets < 10 && nextBatterIdx < batTeam.players.length) {
    nextStrikerIdx = nextBatterIdx;
    nextBatterIdx += 1;
  }

  const overCompleted = !isExtraDelivery && nextLegalBalls > 0 && nextLegalBalls % 6 === 0;
  let nextThisOver = [...innings.thisOver, label];
  let nextBowlerIdx = innings.currentBowlerIdx;

  if (overCompleted) {
    // Rotate strike at end of over
    const tmp = nextStrikerIdx;
    nextStrikerIdx = nextNonStrikerIdx;
    nextNonStrikerIdx = tmp;

    // Cycle bowler among specialists/all-rounders (indices 10, 9, 8, 7, 6, 5)
    const bowlerPool = [10, 9, 8, 7, 6, 5];
    const curPoolPos = bowlerPool.indexOf(innings.currentBowlerIdx);
    nextBowlerIdx = bowlerPool[(curPoolPos + 1) % bowlerPool.length];
    nextThisOver = [];
  }

  const targetReached = typeof targetScore === 'number' && nextRuns >= targetScore;
  const allOut = nextWickets >= 10;
  const oversFinished = nextLegalBalls >= innings.maxBalls;
  const inningsEnded = targetReached || allOut || oversFinished;

  return {
    nextInnings: {
      ...innings,
      runs: nextRuns,
      wickets: nextWickets,
      legalBalls: nextLegalBalls,
      extras: nextExtras,
      strikerIdx: nextStrikerIdx,
      nonStrikerIdx: nextNonStrikerIdx,
      nextBatterIdx,
      currentBowlerIdx: nextBowlerIdx,
      thisOver: nextThisOver,
      ballLog: [...innings.ballLog, eventRecord],
      batterStats,
      bowlerStats,
      freeHitNext: Boolean(outcome.isNoBall),
    },
    inningsEnded,
    overCompleted,
  };
}

export function finalizeMatchResult(session: MatchSession): MatchSession {
  const inn1 = session.innings[0];
  const inn2 = session.innings[1];
  if (!inn2) return session;

  const team1 = getTeamById(inn1.battingTeamId);
  const team2 = getTeamById(inn2.battingTeamId);

  let winnerTeamId: string | null = null;
  let resultSummary = '';

  if (inn2.runs > inn1.runs) {
    winnerTeamId = team2.id;
    const wicketsRemaining = 10 - inn2.wickets;
    resultSummary = `${team2.name} won by ${wicketsRemaining} wicket${wicketsRemaining === 1 ? '' : 's'}`;
  } else if (inn1.runs > inn2.runs) {
    winnerTeamId = team1.id;
    const runMargin = inn1.runs - inn2.runs;
    resultSummary = `${team1.name} won by ${runMargin} run${runMargin === 1 ? '' : 's'}`;
  } else {
    // Super-tiebreaker by boundary count, then coin
    const b1 = Object.values(inn1.batterStats).reduce((acc, s) => acc + s.fours + s.sixes, 0);
    const b2 = Object.values(inn2.batterStats).reduce((acc, s) => acc + s.fours + s.sixes, 0);
    if (b1 !== b2) {
      winnerTeamId = b1 > b2 ? team1.id : team2.id;
      const wName = b1 > b2 ? team1.name : team2.name;
      resultSummary = `Match Tied · ${wName} won on boundary count (${Math.max(b1, b2)}-${Math.min(b1, b2)})`;
    } else {
      winnerTeamId = team1.id;
      resultSummary = `Match Tied · ${team1.name} awarded tiebreak`;
    }
  }

  // Compute Man of the Match
  let bestScore = -1;
  let motm = {
    name: team1.players[0].name,
    teamCode: team1.shortCode,
    summary: 'Match Impact',
  };

  [inn1, inn2].forEach((inn) => {
    const batTeam = getTeamById(inn.battingTeamId);
    const bowlTeam = getTeamById(inn.bowlingTeamId);
    const winBonus = inn.battingTeamId === winnerTeamId ? 15 : 0;

    Object.values(inn.batterStats).forEach((b) => {
      const impact = b.runs * 1.4 + b.fours * 2 + b.sixes * 4 + winBonus;
      if (impact > bestScore && b.balls > 0) {
        bestScore = impact;
        motm = {
          name: b.name,
          teamCode: batTeam.shortCode,
          summary: `${b.runs} (${b.balls}b, ${b.fours}×4, ${b.sixes}×6)`,
        };
      }
    });

    const bowlWinBonus = inn.bowlingTeamId === winnerTeamId ? 15 : 0;
    Object.values(inn.bowlerStats).forEach((bw) => {
      const impact = bw.wickets * 26 - bw.runsConceded * 0.4 + bowlWinBonus;
      if (impact > bestScore && bw.ballsBowled > 0) {
        bestScore = impact;
        motm = {
          name: bw.name,
          teamCode: bowlTeam.shortCode,
          summary: `${bw.wickets}/${bw.runsConceded} (${formatOvers(bw.ballsBowled)} ov)`,
        };
      }
    });
  });

  return {
    ...session,
    winnerTeamId,
    resultSummary,
    manOfTheMatch: motm,
  };
}
