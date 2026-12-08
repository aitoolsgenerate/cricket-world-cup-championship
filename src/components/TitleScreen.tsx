import React, { useEffect, useState } from 'react';
import {
  Flame,
  HelpCircle,
  Play,
  Settings,
  Shield,
  Swords,
  Target,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getTeamById } from '../data/teams';
import { CareerStats, GameSettings, TournamentState } from '../types/cricket';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  career: CareerStats;
  tournament: TournamentState | null;
  settings: GameSettings;
  onPlayNow: () => void;
  onWorldCup: () => void;
  onSelectFormat: (format: 'odi_50' | 't20' | 'test') => void;
  onPractice: () => void;
  onSettings: () => void;
  onTutorial: () => void;
  onToggleSound: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  career,
  tournament,
  settings,
  onPlayNow,
  onWorldCup,
  onSelectFormat,
  onPractice,
  onSettings,
  onTutorial,
  onToggleSound,
}) => {
  const [heroLoaded, setHeroLoaded] = useState(true);
  const [iconLoaded, setIconLoaded] = useState(true);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPlayNow();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onPlayNow]);

  const activeCupTeam = tournament ? getTeamById(tournament.userTeamId) : null;

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#050A14]">
      {/* Floodlit Stadium Key-Art Backdrop */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_35%,#1E3A8A_0%,#091326_55%,#040811_100%)]">
        {heroLoaded && (
          <img
            src="/src/assets/images/cricket_stadium_hero_1796713659147.jpg"
            alt="Floodlit international cricket stadium at twilight"
            referrerPolicy="no-referrer"
            onError={() => setHeroLoaded(false)}
            className="h-full w-full object-cover object-center opacity-80"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#040914]/95 via-[#071124]/82 to-[#061224]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#040811]/95 via-transparent to-[#050A14]/65" />
      </div>

      {/* Top Utility Row with Prominent Front Settings Button */}
      <header className="relative z-10 flex items-center justify-between px-4 pt-3 sm:px-8 sm:pt-4">
        <div className="flex items-center gap-2.5 text-xs font-semibold text-slate-300 tabular-nums">
          <span>Matches {career.matchesPlayed}</span>
          <span aria-hidden="true">·</span>
          <span>Wins {career.matchesWon}</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-300">Cups {career.worldCupsWon}</span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">Best {career.highScoreInnings}</span>
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={onSettings}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-amber-400/40 bg-[#0A162E]/90 px-3 text-xs font-bold text-amber-300 transition-colors hover:bg-blue-900/70"
            aria-label="Open Settings"
          >
            <Settings className="h-4 w-4" />
            <span>Settings</span>
          </button>
          <button
            type="button"
            onClick={onTutorial}
            className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border border-white/15 bg-[#070E1C]/80 px-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-blue-900/60"
            aria-label="How to play"
          >
            <HelpCircle className="h-4 w-4 sm:mr-1" />
            <span className="hidden sm:inline">Guide</span>
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border border-white/15 bg-[#070E1C]/80 text-slate-200 transition-colors hover:bg-blue-900/60"
            aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
          >
            {settings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Championship Logo & 4-Format Game Menu */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center overflow-y-auto px-4 py-2 sm:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Left Column: Logo + Primary CTA + 4 Formats + Practice & Settings */}
          <div className="max-w-xl">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="relative shrink-0">
                {iconLoaded ? (
                  <img
                    src="/icon-192.png"
                    alt="Cricket World Cup Championship crest"
                    onError={() => setIconLoaded(false)}
                    className="h-18 w-18 rounded-2xl border-2 border-amber-400/70 shadow-[0_0_32px_rgba(245,158,11,0.3)] sm:h-24 sm:w-24 object-cover"
                  />
                ) : (
                  <div className="flex h-18 w-18 items-center justify-center rounded-2xl border-2 border-amber-400 bg-blue-950 sm:h-24 sm:w-24">
                    <Trophy className="h-10 w-10 text-amber-400" />
                  </div>
                )}
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
                  World Cup · 50-50 · T20 · Test Match
                </div>
                <h1
                  className="font-display mt-0.5 text-3xl font-extrabold uppercase leading-[0.92] tracking-tight text-white sm:text-5xl"
                  style={{ textWrap: 'balance' }}
                >
                  Cricket World Cup{' '}
                  <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-200 bg-clip-text text-transparent">
                    Championship
                  </span>
                </h1>
              </div>
            </div>

            <p className="mt-2.5 max-w-md text-xs leading-relaxed text-slate-300 sm:text-sm">
              Choose World Cup, 50-50 ODI, T20, or Test Match across 10, 20, or 50 overs with custom kits, bat & ball styles, and English/Urdu commentary.
            </p>

            {/* Menu Buttons */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={onPlayNow}
                className="col-span-2 flex min-h-[54px] items-center justify-between rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 px-5 py-3 text-slate-950 shadow-[0_8px_28px_rgba(245,158,11,0.35)] transition-transform duration-150 hover:scale-[1.01] hover:from-amber-300 hover:to-amber-400 active:scale-[0.98]"
              >
                <span className="flex items-center gap-2.5 font-display text-2xl font-extrabold uppercase tracking-wider">
                  <Play className="h-6 w-6 fill-current" />
                  <span>Play Now</span>
                </span>
                <span className="text-xs font-bold uppercase tracking-wide text-slate-900/80">
                  {tournament && tournament.stage !== 'completed'
                    ? 'Resume Cup Match'
                    : `${settings.defaultOvers} Overs · Quick Start`}
                </span>
              </button>

              {/* 1. World Cup */}
              <button
                type="button"
                onClick={onWorldCup}
                className="flex min-h-[54px] items-center gap-2.5 rounded-xl border border-amber-400/40 bg-blue-950/85 px-3.5 py-2.5 text-left text-white transition-all hover:border-amber-400 hover:bg-blue-900/90 active:scale-[0.98]"
              >
                <Trophy className="h-5 w-5 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-extrabold">
                    {tournament && tournament.stage !== 'completed' && activeCupTeam
                      ? `1. World Cup (${activeCupTeam.shortCode})`
                      : '1. World Cup'}
                  </div>
                  <div className="truncate text-[10px] text-amber-200/80">12-Team Cup</div>
                </div>
              </button>

              {/* 2. 50-50 ODI */}
              <button
                type="button"
                onClick={() => onSelectFormat('odi_50')}
                className="flex min-h-[54px] items-center gap-2.5 rounded-xl border border-blue-400/35 bg-[#0B172E]/90 px-3.5 py-2.5 text-left text-white transition-all hover:border-blue-400 hover:bg-blue-950 active:scale-[0.98]"
              >
                <Swords className="h-5 w-5 text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-extrabold">2. 50-50 ODI</div>
                  <div className="truncate text-[10px] text-slate-300">50 Overs Classic</div>
                </div>
              </button>

              {/* 3. T20 */}
              <button
                type="button"
                onClick={() => onSelectFormat('t20')}
                className="flex min-h-[54px] items-center gap-2.5 rounded-xl border border-emerald-400/35 bg-[#081A18]/90 px-3.5 py-2.5 text-left text-white transition-all hover:border-emerald-400 hover:bg-emerald-950/75 active:scale-[0.98]"
              >
                <Flame className="h-5 w-5 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-extrabold">3. T20 Match</div>
                  <div className="truncate text-[10px] text-emerald-200/80">20 Overs Smash</div>
                </div>
              </button>

              {/* 4. Test Match */}
              <button
                type="button"
                onClick={() => onSelectFormat('test')}
                className="flex min-h-[54px] items-center gap-2.5 rounded-xl border border-slate-300/30 bg-[#101827]/90 px-3.5 py-2.5 text-left text-white transition-all hover:border-white/60 hover:bg-slate-800/90 active:scale-[0.98]"
              >
                <Shield className="h-5 w-5 text-slate-100 shrink-0" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-extrabold">4. Test Match</div>
                  <div className="truncate text-[10px] text-slate-300">White Kit · Red Ball</div>
                </div>
              </button>

              {/* Practice Nets */}
              <button
                type="button"
                onClick={onPractice}
                className="flex min-h-[48px] items-center gap-2.5 rounded-xl border border-white/15 bg-[#081224]/85 px-3.5 py-2 text-left text-sm font-bold text-slate-100 transition-all hover:border-emerald-400/50 hover:bg-[#0D1E38] active:scale-[0.98]"
              >
                <Target className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Practice Nets</span>
              </button>

              {/* Prominent Front Settings */}
              <button
                type="button"
                onClick={onSettings}
                className="flex min-h-[48px] items-center gap-2.5 rounded-xl border border-amber-400/35 bg-[#121D36]/90 px-3.5 py-2 text-left text-sm font-bold text-amber-200 transition-all hover:border-amber-400 hover:bg-[#19284A] active:scale-[0.98]"
              >
                <Settings className="h-4 w-4 text-amber-400 shrink-0" />
                <span>Settings</span>
              </button>
            </div>
          </div>

          {/* Right Column Showcase Card on Desktop */}
          <div className="hidden lg:flex flex-col items-center justify-center rounded-2xl border border-amber-400/25 bg-[#070E1C]/75 p-6 text-center shadow-2xl w-80">
            <img
              src="/icon-512.png"
              alt="Cricket World Cup Championship Trophy Crest"
              className="h-44 w-44 rounded-2xl border border-amber-400/50 shadow-xl object-cover"
            />
            <div className="mt-4 font-display text-2xl font-extrabold uppercase tracking-wide text-amber-300">
              12 Nations · 4 Formats
            </div>
            <p className="mt-1 text-xs text-slate-300">
              World Cup, 50-50, T20 & Test Match with 10, 20 & 50 overs · Works 100% offline.
            </p>
          </div>
        </div>
      </main>

      {/* Bottom Control Hint Line */}
      <footer className="relative z-10 flex items-center justify-between border-t border-white/10 bg-[#040811]/85 px-4 py-2 text-xs text-slate-400 sm:px-8">
        <span>Touch Controls on Mobile · A S D J K Batting · Space Bowl · Esc Pause</span>
        <span className="hidden sm:inline text-amber-300/90">Offline Ready PWA</span>
      </footer>
    </div>
  );
};
