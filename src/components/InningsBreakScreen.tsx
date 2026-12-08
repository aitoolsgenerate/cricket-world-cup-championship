import React from 'react';
import { Play, Trophy } from 'lucide-react';
import { getTeamById } from '../data/teams';
import { formatOvers } from '../game/matchLogic';
import { MatchSession } from '../types/cricket';
import { TeamEmblem } from './TeamEmblem';

interface InningsBreakScreenProps {
  session: MatchSession;
  onStartSecondInnings: () => void;
}

export const InningsBreakScreen: React.FC<InningsBreakScreenProps> = ({
  session,
  onStartSecondInnings,
}) => {
  const inn1 = session.innings[0];
  const batTeam = getTeamById(inn1.battingTeamId);
  const bowlTeam = getTeamById(inn1.bowlingTeamId);
  const target = inn1.runs + 1;
  const userChasing = !session.userBatsFirst;

  const batters = Object.values(inn1.batterStats).filter((b) => b.balls > 0 || b.isOut);
  const bowlers = Object.values(inn1.bowlerStats).filter((b) => b.ballsBowled > 0);

  return (
    <div className="flex h-full w-full flex-col bg-[#081510] text-slate-100">
      <header className="border-b border-white/10 px-4 py-4 text-center sm:px-8">
        <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
          {session.config.format === 'test'
            ? 'Test Match · '
            : session.config.format === 'odi_50'
            ? '50-50 ODI · '
            : session.config.format === 'world_cup'
            ? 'World Cup · '
            : 'T20 · '}
          Innings Break
        </div>
        <h2 className="font-display text-3xl font-extrabold uppercase text-white">
          {bowlTeam.name} Need {target} Runs to Win
        </h2>
        <p className="mt-1 text-sm text-slate-300 tabular-nums">
          {userChasing ? 'Your turn to bat and chase the target' : 'Defend your total with disciplined bowling'} · Required Rate {(target / session.config.overs).toFixed(2)} RPO
        </p>
      </header>

      <div className="custom-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-8">
        <div className="mx-auto max-w-4xl space-y-5">
          {/* Summary Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/15 bg-white/5 p-4">
            <div className="flex items-center gap-3">
              <TeamEmblem team={batTeam} size={44} />
              <div>
                <div className="font-display text-2xl font-bold text-white">{batTeam.name}</div>
                <div className="text-xs text-slate-400">1st Innings Completed</div>
              </div>
            </div>
            <div className="text-right tabular-nums">
              <div className="font-display text-4xl font-extrabold text-amber-400">
                {inn1.runs}/{inn1.wickets}
              </div>
              <div className="text-xs text-slate-300">
                Overs {formatOvers(inn1.legalBalls)} / {session.config.overs} · Extras {inn1.extras}
              </div>
            </div>
          </div>

          {/* Batting Card */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              Batting Scorecard
            </h3>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-1.5">Batter</th>
                  <th className="py-1.5">Status</th>
                  <th className="py-1.5 text-right tabular-nums">R</th>
                  <th className="py-1.5 text-right tabular-nums">B</th>
                  <th className="py-1.5 text-right tabular-nums">4s</th>
                  <th className="py-1.5 text-right tabular-nums">6s</th>
                </tr>
              </thead>
              <tbody>
                {batters.map((b) => (
                  <tr key={b.playerId} className="border-b border-white/5">
                    <td className="py-2 font-semibold text-white">{b.name}</td>
                    <td className="py-2 text-xs text-slate-400">{b.dismissalText}</td>
                    <td className="py-2 text-right font-bold text-amber-300 tabular-nums">{b.runs}</td>
                    <td className="py-2 text-right tabular-nums text-slate-300">{b.balls}</td>
                    <td className="py-2 text-right tabular-nums text-slate-300">{b.fours}</td>
                    <td className="py-2 text-right tabular-nums text-slate-300">{b.sixes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Bowling Card */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              Bowling Figures
            </h3>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-1.5">Bowler</th>
                  <th className="py-1.5 text-right tabular-nums">O</th>
                  <th className="py-1.5 text-right tabular-nums">R</th>
                  <th className="py-1.5 text-right tabular-nums">W</th>
                </tr>
              </thead>
              <tbody>
                {bowlers.map((bw) => (
                  <tr key={bw.playerId} className="border-b border-white/5">
                    <td className="py-2 font-semibold text-white">{bw.name}</td>
                    <td className="py-2 text-right tabular-nums text-slate-300">
                      {formatOvers(bw.ballsBowled)}
                    </td>
                    <td className="py-2 text-right tabular-nums text-slate-300">{bw.runsConceded}</td>
                    <td className="py-2 text-right font-bold text-emerald-400 tabular-nums">{bw.wickets}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <footer className="border-t border-white/10 bg-[#07130E] px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
            <Trophy className="h-4 w-4 text-amber-400" />
            <span>Target: {target} runs</span>
          </div>
          <button
            type="button"
            onClick={onStartSecondInnings}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-8 text-base font-bold text-slate-950 hover:bg-amber-400 sm:w-auto"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Start 2nd Innings</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
