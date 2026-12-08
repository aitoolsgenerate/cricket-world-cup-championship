import React from 'react';
import {
  ArrowLeft,
  Languages,
  Mic,
  MicOff,
  Moon,
  Play,
  Sun,
  User,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { voiceCommentator } from '../audio/voiceCommentator';
import { BALL_COLOR_OPTIONS, BAT_STYLE_OPTIONS } from '../data/customization';
import { STADIUM_VENUES } from '../data/stadiums';
import { getTeamById, TEAMS } from '../data/teams';
import {
  CameraAngle,
  Difficulty,
  GameSettings,
  MatchTime,
  OversOption,
  VoiceLanguage,
} from '../types/cricket';
import { PWAInstallButton } from './PWAInstallButton';
import { TeamEmblem } from './TeamEmblem';

interface SettingsScreenProps {
  settings: GameSettings;
  isMidMatch?: boolean;
  onUpdateSettings: (next: GameSettings) => void;
  onChangeTeam?: (teamId: string) => void;
  onBack: () => void;
  onOpenTutorial: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  isMidMatch = false,
  onUpdateSettings,
  onChangeTeam,
  onBack,
  onOpenTutorial,
}) => {
  const patch = (partial: Partial<GameSettings>) => {
    onUpdateSettings({ ...settings, ...partial });
  };

  const selectedTeam = getTeamById(settings.preferredTeamId);
  const previewShirtName = (
    settings.customShirtName.trim() ||
    selectedTeam.players[0]?.name.split(' ').pop() ||
    'PLAYER'
  )
    .slice(0, 10)
    .toUpperCase();
  const previewTeamTitle = settings.customTeamName.trim() || selectedTeam.name;

  return (
    <div className="flex h-full w-full flex-col bg-[#050A14] text-slate-100">
      <header className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-300 hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isMidMatch ? 'Back to Match' : 'Back'}</span>
        </button>
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
          Settings & Customization
        </h2>
        <div className="w-20" />
      </header>

      <div className="custom-scroll flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-4xl space-y-5">
          {/* Team & Shirt Name Customization */}
          <section className="rounded-xl border border-amber-400/20 bg-white/[0.03] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-bold uppercase text-amber-300">
                  Team & Shirt Name
                </h3>
                <p className="text-xs text-slate-400">
                  Change your country team, custom team title, and the player name printed on jerseys
                </p>
              </div>
              {/* Live Jersey Preview */}
              <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#0A162E] px-3 py-2">
                <svg width="46" height="48" viewBox="0 0 46 48" aria-label="Jersey Preview">
                  <path
                    d="M12 6 L4 14 L9 20 L13 17 L13 43 L33 43 L33 17 L37 20 L42 14 L34 6 L28 4 Q23 8 18 4 Z"
                    fill={selectedTeam.primaryColor}
                    stroke={selectedTeam.secondaryColor}
                    strokeWidth="1.6"
                  />
                  <rect x="13" y="25" width="20" height="4" fill={selectedTeam.secondaryColor} />
                  <text
                    x="23"
                    y="19"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="6.5"
                    fontWeight="800"
                    fontFamily="sans-serif"
                  >
                    {previewShirtName.slice(0, 8)}
                  </text>
                  <text
                    x="23"
                    y="38"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="9"
                    fontWeight="800"
                    fontFamily="sans-serif"
                  >
                    07
                  </text>
                </svg>
                <div className="text-xs">
                  <div className="font-bold text-white">{previewTeamTitle}</div>
                  <div className="text-amber-300 font-semibold">{previewShirtName}</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  <User className="h-3.5 w-3.5 text-amber-300" />
                  <span>Name on Player Shirt (Jersey)</span>
                </span>
                <input
                  type="text"
                  maxLength={12}
                  value={settings.customShirtName}
                  onChange={(e) => patch({ customShirtName: e.target.value })}
                  placeholder={`Default: ${selectedTeam.players[0]?.name.split(' ').pop() ?? 'Player'}`}
                  className="min-h-[44px] w-full rounded-lg border border-white/15 bg-[#0A162E] px-3 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Custom Team Name (Optional)
                </span>
                <input
                  type="text"
                  maxLength={20}
                  value={settings.customTeamName}
                  onChange={(e) => patch({ customTeamName: e.target.value })}
                  placeholder={`Default: ${selectedTeam.name}`}
                  className="min-h-[44px] w-full rounded-lg border border-white/15 bg-[#0A162E] px-3 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </label>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-slate-400">
                Select Team (All 12 Countries Open)
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {TEAMS.map((team) => {
                  const active = settings.preferredTeamId === team.id;
                  return (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => {
                        if (onChangeTeam) onChangeTeam(team.id);
                        else patch({ preferredTeamId: team.id });
                      }}
                      className={`flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-lg border p-2 text-center transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-500/20 text-white'
                          : 'border-white/10 bg-[#0A162E]/70 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <TeamEmblem team={team} size={26} />
                      <span className="truncate w-full text-[11px] font-bold">{team.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Bat & Ball Customization */}
          <section className="rounded-xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
            <h3 className="font-display text-xl font-bold uppercase text-amber-300">
              Bat & Ball Style
            </h3>

            <div>
              <div className="mb-2 text-xs font-semibold text-slate-400">Select Cricket Bat</div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {BAT_STYLE_OPTIONS.map((bat) => {
                  const active = settings.batStyle === bat.id;
                  return (
                    <button
                      key={bat.id}
                      type="button"
                      onClick={() => patch({ batStyle: bat.id })}
                      className={`flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-lg border p-2.5 transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-500/20 text-white'
                          : 'border-white/10 bg-[#0A162E]/70 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <svg width="20" height="40" viewBox="0 0 20 40" aria-hidden="true">
                        <rect x="8" y="2" width="4" height="10" rx="1" fill={bat.gripColor} />
                        <rect
                          x="4"
                          y="12"
                          width="12"
                          height="25"
                          rx="2"
                          fill={bat.bladeColor}
                          stroke={bat.edgeColor}
                          strokeWidth="1.2"
                        />
                        <rect x="5.5" y="17" width="9" height="6" fill={bat.stickerPrimary} />
                        <rect x="6.5" y="25" width="7" height="3.5" fill={bat.stickerSecondary} />
                      </svg>
                      <span className="text-[11px] font-bold">{bat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-slate-400">Select Ball Color</div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
                {BALL_COLOR_OPTIONS.map((ball) => {
                  const active = settings.ballColor === ball.id;
                  return (
                    <button
                      key={ball.id}
                      type="button"
                      onClick={() => patch({ ballColor: ball.id })}
                      className={`flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-lg border p-2 transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-500/20 text-white'
                          : 'border-white/10 bg-[#0A162E]/70 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
                        <defs>
                          <radialGradient id={`ball_${ball.id}`} cx="35%" cy="35%" r="65%">
                            <stop offset="0%" stopColor={ball.highlight} />
                            <stop offset="55%" stopColor={ball.base} />
                            <stop offset="100%" stopColor={ball.shadow} />
                          </radialGradient>
                        </defs>
                        <circle cx="14" cy="14" r="11" fill={`url(#ball_${ball.id})`} />
                        <path
                          d="M8 6 Q14 14 8 22 M20 6 Q14 14 20 22"
                          stroke={ball.seam}
                          strokeWidth="1.4"
                          strokeDasharray="2 1.5"
                          fill="none"
                        />
                      </svg>
                      <span className="text-[11px] font-bold">{ball.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Playground / Stadium Selector */}
          <section className="rounded-xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
            <h3 className="font-display text-xl font-bold uppercase text-amber-300">
              Playground & Lighting
            </h3>

            <div>
              <div className="mb-2 text-xs font-semibold text-slate-400">Select Stadium Ground</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                {STADIUM_VENUES.map((v) => {
                  const active = settings.defaultStadiumId === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => patch({ defaultStadiumId: v.id })}
                      className={`flex min-h-[76px] flex-col justify-between rounded-lg border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-500/20 text-white'
                          : 'border-white/10 bg-[#0A162E]/70 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        <span className="h-3.5 w-3.5 rounded-sm" style={{ backgroundColor: v.turfDayA }} />
                        <span className="h-3.5 w-3.5 rounded-sm" style={{ backgroundColor: v.standColor }} />
                        <span className="h-3.5 w-3.5 rounded-sm" style={{ backgroundColor: v.cushionColor }} />
                        <span className="h-3.5 w-3.5 rounded-sm" style={{ backgroundColor: v.standTrimColor }} />
                      </div>
                      <div className="mt-1.5">
                        <div className="truncate text-xs font-bold text-white">{v.name}</div>
                        <div className="truncate text-[10px] text-slate-400">{v.city}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-slate-400">Default Lighting</div>
              <div className="grid grid-cols-2 gap-2 max-w-sm">
                {(['day', 'night'] as MatchTime[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => patch({ defaultTimeOfDay: t })}
                    className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold capitalize ${
                      settings.defaultTimeOfDay === t
                        ? 'bg-indigo-400 text-slate-950'
                        : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {t === 'day' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                    <span>{t} Match</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Voice Commentary Language & Audio */}
          <section className="rounded-xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
            <h3 className="font-display text-xl font-bold uppercase text-amber-300">
              Commentary Language & Audio
            </h3>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                  <Languages className="h-4 w-4 text-amber-300" />
                  <span>Voice Commentator Language</span>
                </div>
                <div className="text-xs text-slate-400">
                  Speaks 4 runs, 6 runs, 1 run, and run out in English or Urdu
                </div>
              </div>
              <div className="flex items-center gap-2">
                {(
                  [
                    { id: 'en', label: 'English' },
                    { id: 'ur', label: 'Urdu (اردو)' },
                  ] as Array<{ id: VoiceLanguage; label: string }>
                ).map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => {
                      patch({ voiceLanguage: lang.id });
                      voiceCommentator.previewLanguage(lang.id);
                    }}
                    className={`min-h-[42px] rounded-lg px-3.5 text-xs font-bold ${
                      settings.voiceLanguage === lang.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/10 text-slate-200 hover:bg-white/15'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => voiceCommentator.previewLanguage(settings.voiceLanguage)}
                  className="inline-flex min-h-[42px] items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/15"
                  title="Hear Voice Sample"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Test</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-white">Voice Commentator</div>
                <div className="text-xs text-slate-400">Live spoken calls for 4s, 6s, runs & wickets</div>
              </div>
              <button
                type="button"
                onClick={() => patch({ voiceEnabled: !settings.voiceEnabled })}
                className={`inline-flex min-h-[44px] min-w-[100px] items-center justify-center gap-2 rounded-lg text-xs font-bold ${
                  settings.voiceEnabled ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'
                }`}
              >
                {settings.voiceEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                <span>{settings.voiceEnabled ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-white">Sound Effects</div>
                <div className="text-xs text-slate-400">Bat strikes, stumps, crowd cheers & UI cues</div>
              </div>
              <button
                type="button"
                onClick={() => patch({ soundEnabled: !settings.soundEnabled })}
                className={`inline-flex min-h-[44px] min-w-[100px] items-center justify-center gap-2 rounded-lg text-xs font-bold ${
                  settings.soundEnabled ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-300'
                }`}
              >
                {settings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                <span>{settings.soundEnabled ? 'ON' : 'MUTED'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-white">Stadium Crowd Ambience</div>
                <div className="text-xs text-slate-400">Subtle live match atmosphere during play</div>
              </div>
              <button
                type="button"
                onClick={() => patch({ ambienceEnabled: !settings.ambienceEnabled })}
                className={`min-h-[44px] min-w-[100px] rounded-lg text-xs font-bold ${
                  settings.ambienceEnabled ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-300'
                }`}
              >
                {settings.ambienceEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-xs text-slate-300">
                <span>Master Volume</span>
                <span className="tabular-nums">{Math.round(settings.volume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.volume * 100)}
                onChange={(e) => patch({ volume: Number(e.target.value) / 100 })}
                className="w-full accent-amber-500"
              />
            </div>
          </section>

          {/* Gameplay Defaults */}
          <section className="rounded-xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
            <h3 className="font-display text-xl font-bold uppercase text-amber-300">Gameplay & Controls</h3>

            <div>
              <div className="mb-2 text-xs font-semibold text-slate-400">Broadcast Camera Angle</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'bowler', label: 'Behind Bowler (TV)' },
                    { id: 'batter', label: 'Behind Batter' },
                  ] as Array<{ id: CameraAngle; label: string }>
                ).map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => patch({ cameraAngle: cam.id })}
                    className={`min-h-[44px] rounded-lg text-xs font-bold ${
                      settings.cameraAngle === cam.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-2 text-xs font-semibold text-slate-400">Default Overs</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {([5, 10, 20, 50] as OversOption[]).map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => patch({ defaultOvers: o })}
                      className={`min-h-[42px] rounded-lg text-xs font-bold tabular-nums ${
                        settings.defaultOvers === o
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {o} Ov
                    </button>
                  ))}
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
                    ] as Array<{ id: Difficulty; label: string }>
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => patch({ difficulty: d.id })}
                      className={`min-h-[42px] rounded-lg text-xs font-bold ${
                        settings.difficulty === d.id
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

            <div className="flex items-center justify-between pt-2">
              <div>
                <div className="text-sm font-semibold text-white">Show Keyboard Key Guides</div>
                <div className="text-xs text-slate-400">Displays A S D J K shortcut hints on shot buttons</div>
              </div>
              <button
                type="button"
                onClick={() => patch({ showKeyGuides: !settings.showKeyGuides })}
                className={`min-h-[44px] min-w-[90px] rounded-lg text-xs font-bold ${
                  settings.showKeyGuides ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-300'
                }`}
              >
                {settings.showKeyGuides ? 'SHOWN' : 'HIDDEN'}
              </button>
            </div>
          </section>

          {/* Controls & Offline Info */}
          <section className="rounded-xl border border-amber-400/20 bg-blue-950/25 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase text-amber-300">
                Offline Play & Installation
              </h3>
              <PWAInstallButton compact />
            </div>
            <div className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-300">
              <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <p>
                All matches, World Cup tournaments, Practice Nets, synthesized crowd & bat audio, Urdu & English commentary, and local progress work 100% offline once cached.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenTutorial}
              className="min-h-[44px] rounded-lg border border-white/20 bg-white/10 px-4 text-xs font-bold text-white hover:bg-white/15"
            >
              View Interactive Controls Guide
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};
