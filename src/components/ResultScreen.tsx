import React from 'react';
import { Award, Home, RotateCcw, Trophy } from 'lucide-react';
import { getTeamById } from '../data/teams';
import { formatOvers } from '../game/matchLogic';
import { MatchSession } from '../types/cricket';
import { TeamEmblem } from './TeamEmblem';

interface ResultScreenProps {
  session: MatchSession;
  onPlayAgain: () => void;
  onContinueTournament?: () => void;
  onMainMenu: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  session,
  onPlayAgain,
  onContinueTournament,
  onMainMenu,
}) => {
  const inn1 = session.innings[0];
  const inn2 = session.innings[1];
  const team1 = getTeamById(inn1.battingTeamId);
  const team2 = inn2 ? getTeamById(inn2.battingTeamId) : getTeamById(inn1.bowlingTeamId);
  const winner = session.winnerTeamId ? getTeamById(session.winnerTeamId) : null;
  const userWon = session.winnerTeamId === session.config.userTeamId;

  return (
    <div className="flex h-full w-full flex-col bg-[#081510] text-slate-100">
      <div className="custom-scroll flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-4xl space-y-6">
          {/* Winner Hero Banner */}
          <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-br from-emerald-950/90 to-[#07130E] p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
              <Trophy className="h-8 w-8" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
              {session.config.format === 'test'
                ? 'Test Match · '
                : session.config.format === 'odi_50'
                ? '50-50 ODI · '
                : session.config.format === 'world_cup'
                ? 'World Cup · '
                : 'T20 · '}
              {userWon ? 'Victory!' : 'Match Complete'}
            </div>
            <h1 className="font-display mt-1 text-4xl font-extrabold uppercase text-white sm:text-5xl">
              {session.resultSummary}
            </h1>

            {winner && (
              <div className="mt-4 inline-flex items-center gap-3 rounded-xl border border-white/15 bg-black/35 px-4 py-2">
                <TeamEmblem team={winner} size={32} />
                <span className="font-display text-xl font-bold text-white">{winner.name}</span>
              </div>
            )}
          </div>

          {/* Match Summary Scores */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-xl border border-white/12 bg-white/5 p-4">
              <div className="flex items-center gap-3">
                <TeamEmblem team={team1} size={40} />
                <div>
                  <div className="font-display text-xl font-bold text-white">{team1.name}</div>
                  <div className="text-xs text-slate-400">1st Innings</div>
                </div>
              </div>
              <div className="text-right tabular-nums">
                <div className="font-display text-3xl font-extrabold text-white">
                  {inn1.runs}/{inn1.wickets}
                </div>
                <div className="text-xs text-slate-400">
                  {formatOvers(inn1.legalBalls)} ov
                </div>
              </div>
            </div>

            {inn2 && (
              <div className="flex items-center justify-between rounded-xl border border-white/12 bg-white/5 p-4">
                <div className="flex items-center gap-3">
                  <TeamEmblem team={team2} size={40} />
                  <div>
                    <div className="font-display text-xl font-bold text-white">{team2.name}</div>
                    <div className="text-xs text-slate-400">2nd Innings</div>
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="font-display text-3xl font-extrabold text-amber-300">
                    {inn2.runs}/{inn2.wickets}
                  </div>
                  <div className="text-xs text-slate-400">
                    {formatOvers(inn2.legalBalls)} ov
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Player of the Match */}
          {session.manOfTheMatch && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-400/25 bg-emerald-950/35 p-4">
              <div className="flex items-center gap-3">
                <Award className="h-7 w-7 text-amber-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Player of the Match
                  </div>
                  <div className="text-lg font-bold text-white">
                    {session.manOfTheMatch.name} ({session.manOfTheMatch.teamCode})
                  </div>
                </div>
              </div>
              <div className="text-sm font-semibold text-amber-300 tabular-nums">
                {session.manOfTheMatch.summary}
              </div>
            </div>
          )}

          {/* Top Performers */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[inn1, inn2].map(
              (inn, idx) =>
                inn && (
                  <div
                    key={idx}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                  >
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                      {getTeamById(inn.battingTeamId).shortCode} Batting
                    </h3>
                    <div className="space-y-1.5 text-sm">
                      {Object.values(inn.batterStats)
                        .filter((b) => b.balls > 0 || b.isOut)
                        .slice(0, 5)
                        .map((b) => (
                          <div
                            key={b.playerId}
                            className="flex items-center justify-between border-b border-white/5 pb-1"
                          >
                            <span className="truncate pr-2 text-slate-200">{b.name}</span>
                            <span className="font-mono-num text-xs font-bold text-amber-300 whitespace-nowrap">
                              {b.runs} ({b.balls})
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                )
            )}
          </div>
        </div>
      </div>

      <footer className="border-t border-white/10 bg-[#07130E] px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-4xl flex-col gap-2.5 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={onMainMenu}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/15"
          >
            <Home className="h-4 w-4" />
            <span>Main Menu</span>
          </button>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            {onContinueTournament ? (
              <button
                type="button"
                onClick={onContinueTournament}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-amber-500 px-7 text-sm font-bold text-slate-950 hover:bg-amber-400"
              >
                <Trophy className="h-4 w-4" />
                <span>Continue World Cup</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPlayAgain}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-amber-500 px-7 text-sm font-bold text-slate-950 hover:bg-amber-400"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Play Again</span>
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
