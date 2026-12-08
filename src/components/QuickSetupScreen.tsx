import React, { useState } from 'react';
import { ArrowLeft, Moon, Play, Sun } from 'lucide-react';
import { STADIUM_VENUES } from '../data/stadiums';
import { TEAMS } from '../data/teams';
import { Difficulty, MatchFormat, MatchTime, OversOption } from '../types/cricket';
import { TeamEmblem } from './TeamEmblem';

type QuickFormat = Extract<MatchFormat, 'odi_50' | 't20' | 'test'>;

interface QuickSetupScreenProps {
  initialFormat?: QuickFormat;
  defaultTeamId?: string;
  defaultStadiumId?: string;
  defaultOvers: OversOption;
  defaultTime: MatchTime;
  defaultDifficulty: Difficulty;
  onBack: () => void;
  onStartMatch: (
    userTeamId: string,
    opponentTeamId: string,
    overs: OversOption,
    timeOfDay: MatchTime,
    difficulty: Difficulty,
    stadiumId: string,
    format: QuickFormat
  ) => void;
}

const FORMAT_PRESETS: Array<{
  id: QuickFormat;
  label: string;
  sub: string;
  defaultOvers: OversOption;
  defaultTime: MatchTime;
}> = [
  { id: 'odi_50', label: '50-50 ODI', sub: '50 Overs One-Day', defaultOvers: 50, defaultTime: 'day' },
  { id: 't20', label: 'T20 Match', sub: '20 Overs Smash', defaultOvers: 20, defaultTime: 'night' },
  { id: 'test', label: 'Test Match', sub: 'White Kit · Red Ball', defaultOvers: 50, defaultTime: 'day' },
];

export const QuickSetupScreen: React.FC<QuickSetupScreenProps> = ({
  initialFormat = 't20',
  defaultTeamId,
  defaultStadiumId,
  defaultOvers,
  defaultTime,
  defaultDifficulty,
  onBack,
  onStartMatch,
}) => {
  const initialPreset = FORMAT_PRESETS.find((f) => f.id === initialFormat);
  const initialUserId = defaultTeamId && TEAMS.some((t) => t.id === defaultTeamId) ? defaultTeamId : TEAMS[0].id;
  const initialOppId = (TEAMS.find((t) => t.id !== initialUserId) ?? TEAMS[1]).id;
  const [format, setFormat] = useState<QuickFormat>(initialFormat);
  const [userTeamId, setUserTeamId] = useState(initialUserId);
  const [opponentTeamId, setOpponentTeamId] = useState(initialOppId);
  const [selectingFor, setSelectingFor] = useState<'user' | 'opponent'>('user');
  const [stadiumId, setStadiumId] = useState(
    defaultStadiumId && STADIUM_VENUES.some((s) => s.id === defaultStadiumId)
      ? defaultStadiumId
      : STADIUM_VENUES[0].id
  );
  const [overs, setOvers] = useState<OversOption>(initialPreset?.defaultOvers ?? defaultOvers);
  const [timeOfDay, setTimeOfDay] = useState<MatchTime>(initialPreset?.defaultTime ?? defaultTime);
  const [difficulty, setDifficulty] = useState<Difficulty>(defaultDifficulty);

  const handleFormatChange = (nextFmt: QuickFormat) => {
    setFormat(nextFmt);
    const preset = FORMAT_PRESETS.find((f) => f.id === nextFmt);
    if (preset) {
      setOvers(preset.defaultOvers);
      setTimeOfDay(preset.defaultTime);
    }
  };

  const userTeam = TEAMS.find((t) => t.id === userTeamId) ?? TEAMS[0];
  const oppTeam = TEAMS.find((t) => t.id === opponentTeamId) ?? TEAMS[1];

  const handlePickTeam = (id: string) => {
    if (selectingFor === 'user') {
      setUserTeamId(id);
      if (id === opponentTeamId) {
        const alt = TEAMS.find((t) => t.id !== id);
        if (alt) setOpponentTeamId(alt.id);
      }
      setSelectingFor('opponent');
    } else {
      if (id === userTeamId) return;
      setOpponentTeamId(id);
    }
  };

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
          {format === 'odi_50' ? '50-50 ODI Setup' : format === 'test' ? 'Test Match Setup' : 'T20 Match Setup'}
        </h2>
        <div className="w-16" />
      </header>

      <div className="custom-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-8">
        <div className="mx-auto max-w-5xl space-y-6">
          {/* Format Switcher */}
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-400">Match Format</div>
            <div className="grid grid-cols-3 gap-2.5">
              {FORMAT_PRESETS.map((fmt) => {
                const active = format === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => handleFormatChange(fmt.id)}
                    className={`flex min-h-[58px] flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition-colors ${
                      active
                        ? 'border-amber-400 bg-amber-500/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span className="text-sm font-extrabold">{fmt.label}</span>
                    <span className="text-[11px] text-slate-400">{fmt.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Matchup Preview */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setSelectingFor('user')}
              className={`flex items-center gap-4 rounded-xl border p-4 text-left transition-colors ${
                selectingFor === 'user'
                  ? 'border-amber-400 bg-amber-500/10'
                  : 'border-white/15 bg-white/5 hover:bg-white/10'
              }`}
            >
              <TeamEmblem team={userTeam} size={48} />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-amber-300">Your Country (Tap to change)</div>
                <div className="font-display text-2xl font-bold text-white truncate">{userTeam.name}</div>
                <div className="text-xs text-slate-400 tabular-nums">
                  BAT {userTeam.batRating} · BOWL {userTeam.bowlRating} · FLD {userTeam.fieldRating}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectingFor('opponent')}
              className={`flex items-center gap-4 rounded-xl border p-4 text-left transition-colors ${
                selectingFor === 'opponent'
                  ? 'border-emerald-400 bg-emerald-500/10'
                  : 'border-white/15 bg-white/5 hover:bg-white/10'
              }`}
            >
              <TeamEmblem team={oppTeam} size={48} />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-emerald-300">Opponent Country (Tap to change)</div>
                <div className="font-display text-2xl font-bold text-white truncate">{oppTeam.name}</div>
                <div className="text-xs text-slate-400 tabular-nums">
                  BAT {oppTeam.batRating} · BOWL {oppTeam.bowlRating} · FLD {oppTeam.fieldRating}
                </div>
              </div>
            </button>
          </div>

          {/* All 12 Countries (All Unlocked) */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-300">
                Select {selectingFor === 'user' ? 'Your Country' : 'Opponent Country'}
              </h3>
              <span className="text-xs text-amber-300">All 12 Countries Open</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
              {TEAMS.map((team) => {
                const isUser = team.id === userTeamId;
                const isOpp = team.id === opponentTeamId;
                const disabled = selectingFor === 'opponent' && isUser;
                return (
                  <button
                    key={team.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => handlePickTeam(team.id)}
                    className={`flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-center transition-all ${
                      isUser
                        ? 'border-amber-400 bg-amber-500/15'
                        : isOpp
                        ? 'border-emerald-400 bg-emerald-500/15'
                        : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10'
                    } ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
                  >
                    <TeamEmblem team={team} size={32} />
                    <div className="text-xs font-bold text-white truncate max-w-full">{team.name}</div>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      {isUser ? 'YOU' : isOpp ? 'CPU' : team.shortCode}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stadium Stage Selector (Distinct Colorful Stadiums) */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-300">Select Stadium Stage & Color</h3>
              <span className="text-xs text-slate-400">5 Arenas Open</span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
              {STADIUM_VENUES.map((v) => {
                const selected = stadiumId === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setStadiumId(v.id)}
                    className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-all ${
                      selected
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-white/10 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-3.5 w-3.5 rounded-sm border border-white/30"
                        style={{ backgroundColor: v.standColor }}
                      />
                      <span
                        className="h-3.5 w-3.5 rounded-sm border border-white/30"
                        style={{ backgroundColor: v.turfDayA }}
                      />
                      <span
                        className="h-3.5 w-3.5 rounded-sm border border-white/30"
                        style={{ backgroundColor: v.cushionColor }}
                      />
                    </div>
                    <div className="text-xs font-bold text-white">{v.name}</div>
                    <div className="text-[11px] text-slate-400">{v.city}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Match Rules & Conditions */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-3">
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-400">Overs per Innings</div>
              <div className="grid grid-cols-5 gap-1.5">
                {([2, 5, 10, 20, 50] as OversOption[]).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setOvers(o)}
                    className={`min-h-[44px] rounded-lg text-xs sm:text-sm font-bold transition-colors tabular-nums ${
                      overs === o
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-white/10 text-slate-200 hover:bg-white/15'
                    }`}
                  >
                    {o}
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
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-sm font-bold transition-colors ${
                    timeOfDay === 'day'
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-white/10 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <Sun className="h-4 w-4" />
                  <span>Day</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTimeOfDay('night')}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-sm font-bold transition-colors ${
                    timeOfDay === 'night'
                      ? 'bg-indigo-400 text-slate-950'
                      : 'bg-white/10 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <Moon className="h-4 w-4" />
                  <span>Night</span>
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
                    className={`min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
                      difficulty === d.id
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-white/10 text-slate-200 hover:bg-white/15'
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
            onClick={() => onStartMatch(userTeamId, opponentTeamId, overs, timeOfDay, difficulty, stadiumId, format)}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-8 text-base font-bold text-slate-950 hover:bg-amber-400 sm:w-auto"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Proceed to Coin Toss</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
