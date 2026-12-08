import React, { useState } from 'react';
import { ArrowLeft, Moon, Sun, Target } from 'lucide-react';
import { STADIUM_VENUES } from '../data/stadiums';
import { TEAMS } from '../data/teams';
import { BowlPace, Difficulty, MatchTime } from '../types/cricket';
import { TeamEmblem } from './TeamEmblem';

interface PracticeSetupScreenProps {
  defaultTeamId?: string;
  defaultStadiumId?: string;
  defaultTime: MatchTime;
  defaultDifficulty: Difficulty;
  onBack: () => void;
  onStartPractice: (
    userTeamId: string,
    pace: BowlPace,
    timeOfDay: MatchTime,
    difficulty: Difficulty,
    stadiumId: string
  ) => void;
}

export const PracticeSetupScreen: React.FC<PracticeSetupScreenProps> = ({
  defaultTeamId,
  defaultStadiumId,
  defaultTime,
  defaultDifficulty,
  onBack,
  onStartPractice,
}) => {
  const [teamId, setTeamId] = useState(
    defaultTeamId && TEAMS.some((t) => t.id === defaultTeamId) ? defaultTeamId : TEAMS[0].id
  );
  const [stadiumId, setStadiumId] = useState(
    defaultStadiumId && STADIUM_VENUES.some((s) => s.id === defaultStadiumId)
      ? defaultStadiumId
      : STADIUM_VENUES[0].id
  );
  const [pace, setPace] = useState<BowlPace>('FAST');
  const [timeOfDay, setTimeOfDay] = useState<MatchTime>(defaultTime);
  const [difficulty, setDifficulty] = useState<Difficulty>(defaultDifficulty);

  return (
    <div className="flex h-full w-full flex-col bg-[#050A14] text-slate-100">
      <header className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
          Practice Nets
        </h2>
        <div className="w-16" />
      </header>

      <div className="custom-scroll flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/35 p-4 text-sm text-slate-200">
            Select any country and stadium to sharpen your timing against Fast, Medium, or Spin bowling.
          </div>

          <div>
            <h3 className="mb-2.5 text-sm font-semibold text-slate-300">Select Country Kit (All 12 Open)</h3>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {TEAMS.map((team) => (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => setTeamId(team.id)}
                  className={`flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 transition-all ${
                    teamId === team.id
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <TeamEmblem team={team} size={32} />
                  <span className="text-xs font-bold text-white truncate max-w-full">{team.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2.5 text-sm font-semibold text-slate-300">Select Stadium Arena</h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
              {STADIUM_VENUES.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setStadiumId(v.id)}
                  className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-all ${
                    stadiumId === v.id
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: v.standColor }} />
                    <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: v.turfDayA }} />
                    <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: v.cushionColor }} />
                  </div>
                  <div className="text-xs font-bold text-white">{v.name}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-3">
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-400">Starting Bowler Type</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['FAST', 'MEDIUM', 'SPIN'] as BowlPace[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPace(p)}
                    className={`min-h-[44px] rounded-lg text-xs font-bold ${
                      pace === p ? 'bg-amber-500 text-slate-950' : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-slate-400">Stadium Lighting</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setTimeOfDay('day')}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold ${
                    timeOfDay === 'day' ? 'bg-sky-400 text-slate-950' : 'bg-white/10 text-slate-200'
                  }`}
                >
                  <Sun className="h-4 w-4" />
                  <span>Day</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTimeOfDay('night')}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold ${
                    timeOfDay === 'night' ? 'bg-indigo-400 text-slate-950' : 'bg-white/10 text-slate-200'
                  }`}
                >
                  <Moon className="h-4 w-4" />
                  <span>Night</span>
                </button>
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-slate-400">Timing Window</div>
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
            onClick={() => onStartPractice(teamId, pace, timeOfDay, difficulty, stadiumId)}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-8 text-base font-bold text-slate-950 hover:bg-emerald-400 sm:w-auto"
          >
            <Target className="h-5 w-5" />
            <span>Enter Practice Nets</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
