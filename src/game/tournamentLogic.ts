import { TEAMS, getTeamById } from '../data/teams';
import {
  Difficulty,
  GroupStanding,
  MatchTime,
  OversOption,
  TournamentFixture,
  TournamentState,
} from '../types/cricket';

export function createTournament(
  userTeamId: string,
  overs: OversOption,
  timeOfDay: MatchTime,
  difficulty: Difficulty
): TournamentState {
  // All 12 countries enter: 6 in Group A (with user team) and 6 in Group B
  const others = TEAMS.filter((t) => t.id !== userTeamId).sort(() => Math.random() - 0.5);
  const groupA = [userTeamId, ...others.slice(0, 5).map((t) => t.id)];
  const groupB = others.slice(5, 11).map((t) => t.id);

  const standings: GroupStanding[] = [
    ...groupA.map((teamId) => ({
      teamId,
      group: 'A' as const,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      runsFor: 0,
      ballsFaced: 0,
      runsAgainst: 0,
      ballsBowled: 0,
      points: 0,
    })),
    ...groupB.map((teamId) => ({
      teamId,
      group: 'B' as const,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      runsFor: 0,
      ballsFaced: 0,
      runsAgainst: 0,
      ballsBowled: 0,
      points: 0,
    })),
  ];

  const fixtures: TournamentFixture[] = [];
  let roundCounter = 1;

  const buildRoundRobin = (groupTeams: string[], group: 'A' | 'B') => {
    for (let i = 0; i < groupTeams.length; i++) {
      for (let j = i + 1; j < groupTeams.length; j++) {
        fixtures.push({
          id: `grp_${group}_${i}_${j}`,
          stage: 'group',
          group,
          round: roundCounter++,
          teamAId: groupTeams[i],
          teamBId: groupTeams[j],
          played: false,
        });
      }
    }
  };

  buildRoundRobin(groupA, 'A');
  buildRoundRobin(groupB, 'B');

  return {
    id: `wc_${Date.now()}`,
    userTeamId,
    overs,
    timeOfDay,
    difficulty,
    stage: 'group',
    standings,
    fixtures,
    updatedAt: Date.now(),
  };
}

export function calcNRR(s: GroupStanding): number {
  const rfRate = s.ballsFaced > 0 ? (s.runsFor / s.ballsFaced) * 6 : 0;
  const raRate = s.ballsBowled > 0 ? (s.runsAgainst / s.ballsBowled) * 6 : 0;
  return rfRate - raRate;
}

export function sortGroupStandings(standings: GroupStanding[], group: 'A' | 'B'): GroupStanding[] {
  return standings
    .filter((s) => s.group === group)
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return calcNRR(b) - calcNRR(a);
    });
}

function simulateAIMatch(
  teamAId: string,
  teamBId: string,
  overs: OversOption
): {
  winnerId: string;
  runsA: number;
  ballsA: number;
  runsB: number;
  ballsB: number;
  summary: string;
} {
  const a = getTeamById(teamAId);
  const b = getTeamById(teamBId);
  const maxBalls = overs * 6;

  const baseRPO = 7.8;
  const aStrength = (a.batRating - b.bowlRating) * 0.08 + (Math.random() - 0.5) * 3.2;
  const bStrength = (b.batRating - a.bowlRating) * 0.08 + (Math.random() - 0.5) * 3.2;

  const runsA = Math.max(overs * 5, Math.round(overs * (baseRPO + aStrength)));
  const target = runsA + 1;
  const rawRunsB = Math.max(overs * 4, Math.round(overs * (baseRPO + bStrength)));

  if (rawRunsB >= target) {
    const ballsB = Math.max(
      Math.round(maxBalls * 0.72),
      Math.min(maxBalls, Math.round(maxBalls * (target / (rawRunsB + 2))))
    );
    const wktsLeft = Math.floor(Math.random() * 5) + 3;
    return {
      winnerId: teamBId,
      runsA,
      ballsA: maxBalls,
      runsB: target + Math.floor(Math.random() * 4),
      ballsB,
      summary: `${b.shortCode} won by ${wktsLeft} wkts`,
    };
  }

  const runsB = Math.min(runsA - 1, rawRunsB);
  return {
    winnerId: teamAId,
    runsA,
    ballsA: maxBalls,
    runsB,
    ballsB: maxBalls,
    summary: `${a.shortCode} won by ${runsA - runsB} runs`,
  };
}

function applyResultToStandings(
  standings: GroupStanding[],
  teamAId: string,
  teamBId: string,
  runsA: number,
  ballsA: number,
  runsB: number,
  ballsB: number,
  winnerId: string
): GroupStanding[] {
  return standings.map((s) => {
    if (s.teamId === teamAId) {
      const won = winnerId === teamAId;
      return {
        ...s,
        played: s.played + 1,
        won: s.won + (won ? 1 : 0),
        lost: s.lost + (won ? 0 : 1),
        points: s.points + (won ? 2 : 0),
        runsFor: s.runsFor + runsA,
        ballsFaced: s.ballsFaced + ballsA,
        runsAgainst: s.runsAgainst + runsB,
        ballsBowled: s.ballsBowled + ballsB,
      };
    }
    if (s.teamId === teamBId) {
      const won = winnerId === teamBId;
      return {
        ...s,
        played: s.played + 1,
        won: s.won + (won ? 1 : 0),
        lost: s.lost + (won ? 0 : 1),
        points: s.points + (won ? 2 : 0),
        runsFor: s.runsFor + runsB,
        ballsFaced: s.ballsFaced + ballsB,
        runsAgainst: s.runsAgainst + runsA,
        ballsBowled: s.ballsBowled + ballsA,
      };
    }
    return s;
  });
}

export function getNextUserFixture(tournament: TournamentState): TournamentFixture | null {
  return (
    tournament.fixtures.find(
      (f) =>
        !f.played &&
        (f.teamAId === tournament.userTeamId || f.teamBId === tournament.userTeamId)
    ) ?? null
  );
}

export function recordTournamentMatchResult(
  tournament: TournamentState,
  fixtureId: string,
  winnerId: string,
  runsA: number,
  ballsA: number,
  runsB: number,
  ballsB: number,
  summary: string
): TournamentState {
  let nextStandings = [...tournament.standings];
  let nextFixtures = tournament.fixtures.map((f) => {
    if (f.id !== fixtureId) return f;
    return {
      ...f,
      played: true,
      winnerId,
      summary,
    };
  });

  const playedFixture = nextFixtures.find((f) => f.id === fixtureId);

  if (playedFixture && playedFixture.stage === 'group') {
    nextStandings = applyResultToStandings(
      nextStandings,
      playedFixture.teamAId,
      playedFixture.teamBId,
      runsA,
      ballsA,
      runsB,
      ballsB,
      winnerId
    );

    let simBudget = 5;
    nextFixtures = nextFixtures.map((f) => {
      if (
        simBudget > 0 &&
        !f.played &&
        f.stage === 'group' &&
        f.teamAId !== tournament.userTeamId &&
        f.teamBId !== tournament.userTeamId
      ) {
        simBudget -= 1;
        const sim = simulateAIMatch(f.teamAId, f.teamBId, tournament.overs);
        nextStandings = applyResultToStandings(
          nextStandings,
          f.teamAId,
          f.teamBId,
          sim.runsA,
          sim.ballsA,
          sim.runsB,
          sim.ballsB,
          sim.winnerId
        );
        return {
          ...f,
          played: true,
          winnerId: sim.winnerId,
          summary: sim.summary,
        };
      }
      return f;
    });

    const userHasPendingGroup = nextFixtures.some(
      (f) =>
        f.stage === 'group' &&
        !f.played &&
        (f.teamAId === tournament.userTeamId || f.teamBId === tournament.userTeamId)
    );

    if (!userHasPendingGroup) {
      nextFixtures = nextFixtures.map((f) => {
        if (f.stage === 'group' && !f.played) {
          const sim = simulateAIMatch(f.teamAId, f.teamBId, tournament.overs);
          nextStandings = applyResultToStandings(
            nextStandings,
            f.teamAId,
            f.teamBId,
            sim.runsA,
            sim.ballsA,
            sim.runsB,
            sim.ballsB,
            sim.winnerId
          );
          return {
            ...f,
            played: true,
            winnerId: sim.winnerId,
            summary: sim.summary,
          };
        }
        return f;
      });

      const topA = sortGroupStandings(nextStandings, 'A');
      const topB = sortGroupStandings(nextStandings, 'B');

      // Quarter-Finals (Top 4 from Group A & Top 4 from Group B = 8 Teams!)
      const qfPairs: Array<[string, string]> = [
        [topA[0].teamId, topB[3].teamId],
        [topB[0].teamId, topA[3].teamId],
        [topA[1].teamId, topB[2].teamId],
        [topB[1].teamId, topA[2].teamId],
      ];

      const userInQF = qfPairs.some(
        ([a, b]) => a === tournament.userTeamId || b === tournament.userTeamId
      );

      if (!userInQF) {
        const qfWinners: string[] = [];
        qfPairs.forEach(([a, b], idx) => {
          const sim = simulateAIMatch(a, b, tournament.overs);
          qfWinners.push(sim.winnerId);
          nextFixtures.push({
            id: `qf_${idx + 1}`,
            stage: 'quarter',
            round: 80 + idx,
            teamAId: a,
            teamBId: b,
            played: true,
            winnerId: sim.winnerId,
            summary: sim.summary,
          });
        });
        const sf1 = simulateAIMatch(qfWinners[0], qfWinners[3], tournament.overs);
        const sf2 = simulateAIMatch(qfWinners[1], qfWinners[2], tournament.overs);
        const fin = simulateAIMatch(sf1.winnerId, sf2.winnerId, tournament.overs);
        nextFixtures.push(
          {
            id: 'semi_1',
            stage: 'semi',
            round: 90,
            teamAId: qfWinners[0],
            teamBId: qfWinners[3],
            played: true,
            winnerId: sf1.winnerId,
            summary: sf1.summary,
          },
          {
            id: 'semi_2',
            stage: 'semi',
            round: 91,
            teamAId: qfWinners[1],
            teamBId: qfWinners[2],
            played: true,
            winnerId: sf2.winnerId,
            summary: sf2.summary,
          },
          {
            id: 'final_1',
            stage: 'final',
            round: 100,
            teamAId: sf1.winnerId,
            teamBId: sf2.winnerId,
            played: true,
            winnerId: fin.winnerId,
            summary: fin.summary,
          }
        );
        return {
          ...tournament,
          stage: 'completed',
          standings: nextStandings,
          fixtures: nextFixtures,
          championTeamId: fin.winnerId,
          updatedAt: Date.now(),
        };
      }

      qfPairs.forEach(([a, b], idx) => {
        const involvesUser = a === tournament.userTeamId || b === tournament.userTeamId;
        if (involvesUser) {
          nextFixtures.push({
            id: `qf_${idx + 1}`,
            stage: 'quarter',
            round: 80 + idx,
            teamAId: a,
            teamBId: b,
            played: false,
          });
        } else {
          const sim = simulateAIMatch(a, b, tournament.overs);
          nextFixtures.push({
            id: `qf_${idx + 1}`,
            stage: 'quarter',
            round: 80 + idx,
            teamAId: a,
            teamBId: b,
            played: true,
            winnerId: sim.winnerId,
            summary: sim.summary,
          });
        }
      });

      return {
        ...tournament,
        stage: 'quarter',
        standings: nextStandings,
        fixtures: nextFixtures,
        updatedAt: Date.now(),
      };
    }

    return {
      ...tournament,
      standings: nextStandings,
      fixtures: nextFixtures,
      updatedAt: Date.now(),
    };
  }

  // Quarter-Final played
  if (playedFixture && playedFixture.stage === 'quarter') {
    const qfs = nextFixtures.filter((f) => f.stage === 'quarter');
    const qf1 = qfs[0]?.winnerId ?? tournament.userTeamId;
    const qf2 = qfs[1]?.winnerId ?? tournament.userTeamId;
    const qf3 = qfs[2]?.winnerId ?? tournament.userTeamId;
    const qf4 = qfs[3]?.winnerId ?? tournament.userTeamId;

    if (winnerId !== tournament.userTeamId) {
      const sf1 = simulateAIMatch(qf1, qf4, tournament.overs);
      const sf2 = simulateAIMatch(qf2, qf3, tournament.overs);
      const fin = simulateAIMatch(sf1.winnerId, sf2.winnerId, tournament.overs);
      nextFixtures.push(
        {
          id: 'semi_1',
          stage: 'semi',
          round: 90,
          teamAId: qf1,
          teamBId: qf4,
          played: true,
          winnerId: sf1.winnerId,
          summary: sf1.summary,
        },
        {
          id: 'semi_2',
          stage: 'semi',
          round: 91,
          teamAId: qf2,
          teamBId: qf3,
          played: true,
          winnerId: sf2.winnerId,
          summary: sf2.summary,
        },
        {
          id: 'final_1',
          stage: 'final',
          round: 100,
          teamAId: sf1.winnerId,
          teamBId: sf2.winnerId,
          played: true,
          winnerId: fin.winnerId,
          summary: fin.summary,
        }
      );
      return {
        ...tournament,
        stage: 'completed',
        standings: nextStandings,
        fixtures: nextFixtures,
        championTeamId: fin.winnerId,
        updatedAt: Date.now(),
      };
    }

    // Advance to Semi-Finals
    const sfPairs: Array<[string, string]> = [
      [qf1, qf4],
      [qf2, qf3],
    ];
    sfPairs.forEach(([a, b], idx) => {
      const involvesUser = a === tournament.userTeamId || b === tournament.userTeamId;
      if (involvesUser) {
        nextFixtures.push({
          id: `semi_${idx + 1}`,
          stage: 'semi',
          round: 90 + idx,
          teamAId: a,
          teamBId: b,
          played: false,
        });
      } else {
        const sim = simulateAIMatch(a, b, tournament.overs);
        nextFixtures.push({
          id: `semi_${idx + 1}`,
          stage: 'semi',
          round: 90 + idx,
          teamAId: a,
          teamBId: b,
          played: true,
          winnerId: sim.winnerId,
          summary: sim.summary,
        });
      }
    });

    return {
      ...tournament,
      stage: 'semi',
      standings: nextStandings,
      fixtures: nextFixtures,
      updatedAt: Date.now(),
    };
  }

  // Semi-final played
  if (playedFixture && playedFixture.stage === 'semi') {
    const sf1 = nextFixtures.find((f) => f.id === 'semi_1');
    const sf2 = nextFixtures.find((f) => f.id === 'semi_2');

    if (winnerId !== tournament.userTeamId) {
      const otherWinner = sf1?.id === fixtureId ? sf2?.winnerId : sf1?.winnerId;
      const finWinner = otherWinner ?? winnerId;
      const fin = simulateAIMatch(winnerId, finWinner, tournament.overs);
      nextFixtures.push({
        id: 'final_1',
        stage: 'final',
        round: 100,
        teamAId: winnerId,
        teamBId: finWinner,
        played: true,
        winnerId: fin.winnerId,
        summary: fin.summary,
      });
      return {
        ...tournament,
        stage: 'completed',
        standings: nextStandings,
        fixtures: nextFixtures,
        championTeamId: fin.winnerId,
        updatedAt: Date.now(),
      };
    }

    const finalistA = sf1?.winnerId ?? tournament.userTeamId;
    const finalistB = sf2?.winnerId ?? tournament.userTeamId;
    nextFixtures.push({
      id: 'final_1',
      stage: 'final',
      round: 100,
      teamAId: finalistA,
      teamBId: finalistB,
      played: false,
    });
    return {
      ...tournament,
      stage: 'final',
      standings: nextStandings,
      fixtures: nextFixtures,
      updatedAt: Date.now(),
    };
  }

  // Final played
  if (playedFixture && playedFixture.stage === 'final') {
    return {
      ...tournament,
      stage: 'completed',
      standings: nextStandings,
      fixtures: nextFixtures,
      championTeamId: winnerId,
      updatedAt: Date.now(),
    };
  }

  return {
    ...tournament,
    standings: nextStandings,
    fixtures: nextFixtures,
    updatedAt: Date.now(),
  };
}
