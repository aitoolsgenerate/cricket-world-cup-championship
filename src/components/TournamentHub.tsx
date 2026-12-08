import React, { useState } from 'react';
import { ArrowLeft, Play, RotateCcw, Trophy } from 'lucide-react';
import { TEAMS, getTeamById } from '../data/teams';
import { calcNRR, getNextUserFixture, sortGroupStandings } from '../game/tournamentLogic';
import { Difficulty, MatchTime, OversOption, TournamentFixture, TournamentState } from '../types/cricket';
import { TeamEmblem } from './TeamEmblem';

interface TournamentHubProps {
  tournament: TournamentState | null;
  defaultTeamId?: string;
  defaultOvers: OversOption;
  defaultTime: MatchTime;
  defaultDifficulty: Difficulty;
  onBack: () => void;
  onCreateTournament: (
    userTeamId: string,
    overs: OversOption,
    timeOfDay: MatchTime,
    difficulty: Difficulty
  ) => void;
  onResetTournament: () => void;
  onPlayFixture: (fixture: TournamentFixture) => void;
}

export const TournamentHub: React.FC<TournamentHubProps> = ({
  tournament,
  defaultTeamId,
  defaultOvers,
  defaultTime,
  defaultDifficulty,
  onBack,
  onCreateTournament,
  onResetTournament,
  onPlayFixture,
}) => {
  const [selectedTeam, setSelectedTeam] = useState(
    defaultTeamId && TEAMS.some((t) => t.id === defaultTeamId) ? defaultTeamId : TEAMS[0].id
  );
  const [overs, setOvers] = useState<OversOption>(defaultOvers);
  const [timeOfDay, setTimeOfDay] = useState<MatchTime>(defaultTime);
  const [difficulty, setDifficulty] = useState<Difficulty>(defaultDifficulty);
  const [groupTab, setGroupTab] = useState<'A' | 'B'>('A');

  if (!tournament) {
    return (
      <div className="flex h-full w-full flex-col bg-[#050A14] text-slate-100">
        <header className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-300 hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-amber-300">
            World Cup Tournament
          </h2>
          <div className="w-16" />
        </header>

        <div className="custom-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-8">
          <div className="mx-auto max-w-5xl space-y-6">
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-4 text-sm text-amber-100">
              All 12 international countries compete across 4 World Cup Stages: Group Stage → Quarter-Finals → Semi-Finals → Championship Final. Pick any country below to begin!
            </div>

            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-300">Select Your Country</h3>
                <span className="text-xs text-amber-300">All 12 Countries Open</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                {TEAMS.map((team) => (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => setSelectedTeam(team.id)}
                    className={`flex min-h-[82px] flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 transition-all ${
                      selectedTeam === team.id
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-white/10 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <TeamEmblem team={team} size={34} />
                    <span className="text-xs font-bold text-white truncate max-w-full">{team.name}</span>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      OVR {Math.round((team.batRating + team.bowlRating + team.fieldRating) / 3)}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-3">
              <div>
                <div className="mb-2 text-xs font-semibold text-slate-400">Overs per Innings</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {([5, 10, 20, 50] as OversOption[]).map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => setOvers(o)}
                      className={`min-h-[44px] rounded-lg text-sm font-bold tabular-nums ${
                        overs === o ? 'bg-amber-500 text-slate-950' : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {o} Ov
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-semibold text-slate-400">Conditions</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTimeOfDay('day')}
                    className={`min-h-[44px] rounded-lg text-sm font-bold ${
                      timeOfDay === 'day' ? 'bg-sky-400 text-slate-950' : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    Day
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimeOfDay('night')}
                    className={`min-h-[44px] rounded-lg text-sm font-bold ${
                      timeOfDay === 'night' ? 'bg-indigo-400 text-slate-950' : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    Night
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-semibold text-slate-400">Difficulty</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'beginner', label: 'Easy' },
                      { id: 'pro', label: 'Pro' },
                      { id: 'world_class', label: 'Master' },
                    ] as const
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDifficulty(d.id)}
                      className={`min-h-[44px] rounded-lg text-xs font-bold ${
                        difficulty === d.id
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <footer className="border-t border-white/10 bg-[#040811] px-4 py-3 sm:px-8">
          <div className="mx-auto flex max-w-5xl justify-end">
            <button
              type="button"
              onClick={() => onCreateTournament(selectedTeam, overs, timeOfDay, difficulty)}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-8 text-base font-bold text-slate-950 hover:bg-amber-400 sm:w-auto"
            >
              <Trophy className="h-5 w-5" />
              <span>Start World Cup</span>
            </button>
          </div>
        </footer>
      </div>
    );
  }

  const nextFixture = getNextUserFixture(tournament);
  const userTeam = getTeamById(tournament.userTeamId);
  const champion = tournament.championTeamId ? getTeamById(tournament.championTeamId) : null;
  const rows = sortGroupStandings(tournament.standings, groupTab);
  const knockouts = tournament.fixtures.filter((f) => f.stage !== 'group');

  const stageLabel: Record<TournamentState['stage'], string> = {
    group: 'Stage 1 · Group Matches',
    quarter: 'Stage 2 · Quarter-Finals',
    semi: 'Stage 3 · Semi-Finals',
    final: 'Stage 4 · World Cup Final',
    completed: 'Tournament Complete',
  };

  const stagesOrder: Array<{ id: TournamentState['stage']; label: string }> = [
    { id: 'group', label: '1. Group Stage' },
    { id: 'quarter', label: '2. Quarter-Finals' },
    { id: 'semi', label: '3. Semi-Finals' },
    { id: 'final', label: '4. World Cup Final' },
  ];

  const activeStageIdx =
    tournament.stage === 'completed'
      ? 4
      : stagesOrder.findIndex((s) => s.id === tournament.stage);

  return (
    <div className="flex h-full w-full flex-col bg-[#050A14] text-slate-100">
      <header className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-300 hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Menu</span>
        </button>

        <div className="text-center">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
            {stageLabel[tournament.stage]}
          </h2>
        </div>

        <button
          type="button"
          onClick={onResetTournament}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Change Country</span>
        </button>
      </header>

      <div className="custom-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-8">
        <div className="mx-auto max-w-5xl space-y-6">
          {/* Tournament Stage Progress Stepper */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stagesOrder.map((st, idx) => {
              const isCurrent = idx === activeStageIdx;
              const isDone = idx < activeStageIdx;
              return (
                <div
                  key={st.id}
                  className={`rounded-lg border px-3 py-2 text-xs font-bold ${
                    isCurrent
                      ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                      : isDone
                      ? 'border-emerald-400/35 bg-emerald-950/50 text-emerald-300'
                      : 'border-white/10 bg-white/5 text-slate-400'
                  }`}
                >
                  {st.label}
                </div>
              );
            })}
          </div>

          {champion ? (
            <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-amber-400/40 bg-amber-500/10 p-5 sm:flex-row">
              <div className="flex items-center gap-4">
                <TeamEmblem team={champion} size={56} />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    World Cup Champions
                  </div>
                  <div className="font-display text-3xl font-extrabold text-white">
                    {champion.name}
                  </div>
                  <div className="text-sm text-slate-300">
                    {champion.id === userTeam.id
                      ? 'Congratulations! You lifted the Cricket World Cup trophy!'
                      : `${champion.name} won the championship. Pick any country to play again.`}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onResetTournament}
                className="min-h-[48px] rounded-lg bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 whitespace-nowrap"
              >
                Start New World Cup
              </button>
            </div>
          ) : nextFixture ? (
            <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-blue-400/35 bg-blue-950/50 p-5 sm:flex-row">
              <div className="flex items-center gap-4">
                <TeamEmblem team={getTeamById(nextFixture.teamAId)} size={48} />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Next Match · {nextFixture.stage === 'group' ? `Group ${nextFixture.group}` : nextFixture.stage.toUpperCase()} · {tournament.overs} Overs
                  </div>
                  <div className="font-display text-2xl font-bold text-white sm:text-3xl">
                    {getTeamById(nextFixture.teamAId).name} vs {getTeamById(nextFixture.teamBId).name}
                  </div>
                </div>
                <TeamEmblem team={getTeamById(nextFixture.teamBId)} size={48} />
              </div>

              <button
                type="button"
                onClick={() => onPlayFixture(nextFixture)}
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-7 text-base font-bold text-slate-950 hover:bg-amber-400 sm:w-auto whitespace-nowrap"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Play Match</span>
              </button>
            </div>
          ) : null}

          {knockouts.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-amber-300">
                Knockout Bracket
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {knockouts.map((f) => {
                  const tA = getTeamById(f.teamAId);
                  const tB = getTeamById(f.teamBId);
                  return (
                    <div key={f.id} className="rounded-lg border border-white/10 bg-black/30 p-3">
                      <div className="text-[11px] font-semibold uppercase text-slate-400">
                        {f.stage === 'final' ? 'Final' : f.stage === 'semi' ? 'Semi-Final' : 'Quarter-Final'}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-sm font-bold text-white">
                        <span>{tA.shortCode} vs {tB.shortCode}</span>
                        {f.played && f.winnerId && (
                          <span className="text-xs text-emerald-400">
                            {getTeamById(f.winnerId).shortCode} won
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        {f.played ? f.summary : 'Upcoming'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Standings Table */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase tracking-wide text-white">
                Points Table (Top 4 Qualify)
              </h3>
              <div className="flex gap-1 rounded-lg bg-black/40 p-1">
                {(['A', 'B'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGroupTab(g)}
                    className={`min-h-[36px] rounded-md px-3 text-xs font-bold transition-colors ${
                      groupTab === g ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Group {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 pr-4">Country</th>
                    <th className="py-2 px-2 text-right tabular-nums">P</th>
                    <th className="py-2 px-2 text-right tabular-nums">W</th>
                    <th className="py-2 px-2 text-right tabular-nums">L</th>
                    <th className="py-2 px-2 text-right tabular-nums">NRR</th>
                    <th className="py-2 pl-2 text-right tabular-nums">PTS</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => {
                    const team = getTeamById(row.teamId);
                    const isUser = team.id === tournament.userTeamId;
                    const nrr = calcNRR(row);
                    return (
                      <tr
                        key={row.teamId}
                        className={`border-b border-white/5 ${
                          isUser ? 'bg-amber-500/10 font-semibold' : ''
                        }`}
                      >
                        <td className="py-2.5 pr-2 text-xs text-slate-400 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 pr-4">
                          <div className="flex items-center gap-2.5">
                            <TeamEmblem team={team} size={24} />
                            <span className={isUser ? 'text-amber-300' : 'text-white'}>
                              {team.name}
                            </span>
                            {idx < 4 && (
                              <span className="text-[11px] font-semibold text-emerald-400">Q</span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{row.played}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{row.won}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">{row.lost}</td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-slate-300">
                          {nrr >= 0 ? `+${nrr.toFixed(2)}` : nrr.toFixed(2)}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-bold text-amber-300 tabular-nums">
                          {row.points}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
