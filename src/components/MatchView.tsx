import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  HelpCircle,
  Mic,
  MicOff,
  Moon,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Volume2,
  VolumeX,
  LogOut,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { voiceCommentator } from '../audio/voiceCommentator';
import { pickVenueForMatch } from '../data/stadiums';
import { getTeamById } from '../data/teams';
import {
  applyBallOutcome,
  BallOutcomeInput,
  calcRunRate,
  formatOvers,
} from '../game/matchLogic';
import {
  BannerEvent,
  EnginePhase,
  StadiumCricketEngine,
} from '../game/stadiumEngine';
import {
  BowlPace,
  BowlVariation,
  CameraAngle,
  GameSettings,
  InningsState,
  MatchSession,
  MatchTime,
  PracticeStats,
  ShotType,
} from '../types/cricket';
import { TeamEmblem } from './TeamEmblem';

interface MatchViewProps {
  session: MatchSession;
  settings: GameSettings;
  isPractice: boolean;
  onUpdateSession: (next: MatchSession) => void;
  onInningsComplete: (completedSession: MatchSession) => void;
  onMatchComplete: (completedSession: MatchSession) => void;
  onRestartMatch: () => void;
  onExitToMenu: () => void;
  onUpdateSettings: (next: GameSettings) => void;
  onOpenTutorial: () => void;
  onOpenSettings: () => void;
}

const SHOT_BUTTONS: Array<{
  shot: ShotType;
  label: string;
  keyHint: string;
  sub: string;
}> = [
  { shot: 'DEFEND', label: 'DEFEND', keyHint: 'A', sub: 'Safe' },
  { shot: 'DRIVE', label: 'DRIVE', keyHint: 'S', sub: 'Full' },
  { shot: 'LOFT', label: 'LOFT', keyHint: 'D', sub: 'Max 6' },
  { shot: 'CUT', label: 'CUT', keyHint: 'J', sub: 'Off-Side' },
  { shot: 'PULL', label: 'PULL', keyHint: 'K', sub: 'Short' },
];

export const MatchView: React.FC<MatchViewProps> = ({
  session,
  settings,
  isPractice,
  onUpdateSession,
  onInningsComplete,
  onMatchComplete,
  onRestartMatch,
  onExitToMenu,
  onUpdateSettings,
  onOpenTutorial,
  onOpenSettings,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<StadiumCricketEngine | null>(null);

  const [paused, setPaused] = useState(false);
  const [phase, setPhase] = useState<EnginePhase>('IDLE_READY');
  const [banner, setBanner] = useState<BannerEvent | null>(null);
  const [lastCommentary, setLastCommentary] = useState('Welcome to the stadium. Ready for the first delivery!');

  const [localTimeOfDay, setLocalTimeOfDay] = useState<MatchTime>(session.config.timeOfDay);
  const [localCamera, setLocalCamera] = useState<CameraAngle>(settings.cameraAngle);

  // Bowling selection state
  const [bowlPace, setBowlPace] = useState<BowlPace>(
    session.config.practiceBowlerPace ?? 'FAST'
  );
  const [bowlVariation, setBowlVariation] = useState<BowlVariation>('STOCK');
  const [aimCoords, setAimCoords] = useState({ x: 0.25, y: 5.5 });

  // Practice Nets stats
  const [practiceStats, setPracticeStats] = useState<PracticeStats>({
    ballsFaced: 0,
    runsScored: 0,
    fours: 0,
    sixes: 0,
    sweetSpotHits: 0,
    streak: 0,
    bestStreak: 0,
    lastFeedback: 'Time the cursor inside the gold/green bar!',
  });

  // Latest session ref so engine callback always reads fresh state
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const activeInnings: InningsState =
    session.innings[session.currentInningsIndex] ?? session.innings[0];

  const userIsBatting = isPractice
    ? true
    : activeInnings.battingTeamId === session.config.userTeamId;

  const batTeam = getTeamById(activeInnings.battingTeamId);
  const bowlTeam = getTeamById(activeInnings.bowlingTeamId);
  const striker = batTeam.players[activeInnings.strikerIdx] ?? batTeam.players[0];
  const nonStriker = batTeam.players[activeInnings.nonStrikerIdx] ?? batTeam.players[1];
  const currentBowler = bowlTeam.players[activeInnings.currentBowlerIdx] ?? bowlTeam.players[10];

  const targetScore =
    !isPractice && session.currentInningsIndex === 1
      ? session.innings[0].runs + 1
      : null;

  const isTestMatch = session.config.format === 'test';
  const formatLabel =
    session.config.format === 'test'
      ? 'TEST MATCH'
      : session.config.format === 'odi_50'
      ? '50-50 ODI'
      : session.config.format === 'world_cup'
      ? 'WORLD CUP'
      : 'T20';

  const canvasBatTeam = useMemo(
    () =>
      isTestMatch
        ? { ...batTeam, primaryColor: '#F8FAFC', secondaryColor: batTeam.primaryColor }
        : batTeam,
    [isTestMatch, batTeam]
  );
  const canvasBowlTeam = useMemo(
    () =>
      isTestMatch
        ? { ...bowlTeam, primaryColor: '#F8FAFC', secondaryColor: bowlTeam.primaryColor }
        : bowlTeam,
    [isTestMatch, bowlTeam]
  );

  const venue = pickVenueForMatch(
    `${session.config.userTeamId}_${session.config.opponentTeamId}_${session.config.tournamentMatchId ?? session.config.mode}`,
    session.config.stadiumId || settings.defaultStadiumId
  );

  const userShirtName = settings.customShirtName.trim().toUpperCase();
  const strikerShirtName =
    userIsBatting && userShirtName
      ? userShirtName
      : (striker.name.split(' ').pop() ?? 'BAT').toUpperCase();
  const nonStrikerShirtName = (nonStriker.name.split(' ').pop() ?? 'BAT').toUpperCase();
  const bowlerShirtName =
    !userIsBatting && userShirtName
      ? userShirtName
      : (currentBowler.name.split(' ').pop() ?? 'BOWL').toUpperCase();
  const customTeamLabel =
    userIsBatting && settings.customTeamName.trim()
      ? settings.customTeamName.trim()
      : null;

  const handleBallResolved = useCallback(
    (outcome: BallOutcomeInput, timingLabel?: string) => {
      setLastCommentary(outcome.commentary);

      if (isPractice) {
        setPracticeStats((prev) => {
          const isSweet = timingLabel === 'PERFECT TIMING';
          const nextStreak = outcome.isWicket ? 0 : isSweet ? prev.streak + 1 : prev.streak;
          return {
            ballsFaced: prev.ballsFaced + 1,
            runsScored: prev.runsScored + outcome.runs,
            fours: prev.fours + (outcome.isFour ? 1 : 0),
            sixes: prev.sixes + (outcome.isSix ? 1 : 0),
            sweetSpotHits: prev.sweetSpotHits + (isSweet ? 1 : 0),
            streak: nextStreak,
            bestStreak: Math.max(prev.bestStreak, nextStreak),
            lastFeedback: timingLabel || outcome.commentary,
          };
        });
        engineRef.current?.prepareNextBall();
        return;
      }

      const curSession = sessionRef.current;
      const idx = curSession.currentInningsIndex;
      const curInn = curSession.innings[idx];
      if (!curInn) return;

      const tScore = idx === 1 ? curSession.innings[0].runs + 1 : null;
      const { nextInnings, inningsEnded } = applyBallOutcome(curInn, outcome, tScore);

      const nextInningsArr: [InningsState, InningsState | null] =
        idx === 0 ? [nextInnings, curSession.innings[1]] : [curSession.innings[0], nextInnings];

      const updatedSession: MatchSession = {
        ...curSession,
        innings: nextInningsArr,
      };
      onUpdateSession(updatedSession);

      if (inningsEnded) {
        if (idx === 0) {
          onInningsComplete(updatedSession);
        } else {
          onMatchComplete(updatedSession);
        }
        return;
      }

      // Sync engine config for potentially rotated bowler/striker
      const nextBatTeam = getTeamById(nextInnings.battingTeamId);
      const nextBowlTeam = getTeamById(nextInnings.bowlingTeamId);
      const nextStriker = nextBatTeam.players[nextInnings.strikerIdx];
      const nextBowler = nextBowlTeam.players[nextInnings.currentBowlerIdx];

      engineRef.current?.updateConfig({
        batterHand: nextStriker?.battingHand ?? 'R',
        bowlerPace: nextBowler?.bowlingPace ?? 'FAST',
      });
      engineRef.current?.prepareNextBall();
    },
    [isPractice, onInningsComplete, onMatchComplete, onUpdateSession]
  );

  // Initialize Canvas Engine once per match innings mount
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const engine = new StadiumCricketEngine(
      canvas,
      {
        battingTeam: canvasBatTeam,
        bowlingTeam: canvasBowlTeam,
        timeOfDay: localTimeOfDay,
        cameraAngle: localCamera,
        difficulty: session.config.difficulty,
        userIsBatting,
        isPractice,
        practicePace: bowlPace,
        batterHand: striker.battingHand,
        bowlerPace: currentBowler.bowlingPace,
        venue,
        ballColor: settings.ballColor,
        batStyle: settings.batStyle,
        strikerShirtName,
        nonStrikerShirtName,
        bowlerShirtName,
      },
      {
        onPhaseChange: (p) => setPhase(p),
        onBallOutcome: handleBallResolved,
        onBanner: (b, outcome) => {
          setBanner(b);
          if (b && outcome) {
            voiceCommentator.announceOutcome({
              runs: outcome.runs,
              isWicket: outcome.isWicket,
              dismissalType: outcome.dismissalType,
              isSix: outcome.isSix,
              isFour: outcome.isFour,
              isWide: outcome.isWide,
              isNoBall: outcome.isNoBall,
            });
          }
        },
      }
    );

    engineRef.current = engine;
    engine.resize(container.clientWidth, container.clientHeight);
    engine.prepareNextBall();
    engine.startLoop();

    soundEngine.unlock();
    soundEngine.startAmbience();

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        engine.resize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      engine.stopLoop();
      soundEngine.stopAmbience();
      voiceCommentator.stop();
      engineRef.current = null;
    };
    // Intentionally re-init only when innings index or mode changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.currentInningsIndex, isPractice]);

  // Keep engine synced with time/camera/practice pace & live customization
  useEffect(() => {
    engineRef.current?.updateConfig({
      battingTeam: canvasBatTeam,
      bowlingTeam: canvasBowlTeam,
      timeOfDay: localTimeOfDay,
      cameraAngle: localCamera,
      practicePace: bowlPace,
      bowlerPace: isPractice ? bowlPace : currentBowler.bowlingPace,
      batterHand: striker.battingHand,
      venue,
      ballColor: settings.ballColor,
      batStyle: settings.batStyle,
      strikerShirtName,
      nonStrikerShirtName,
      bowlerShirtName,
    });
  }, [
    canvasBatTeam,
    canvasBowlTeam,
    localTimeOfDay,
    localCamera,
    bowlPace,
    isPractice,
    currentBowler.bowlingPace,
    striker.battingHand,
    venue,
    settings.ballColor,
    settings.batStyle,
    strikerShirtName,
    nonStrikerShirtName,
    bowlerShirtName,
  ]);

  // Sync bowling aim with engine
  useEffect(() => {
    if (!userIsBatting) {
      engineRef.current?.setBowlingAim(aimCoords.x, aimCoords.y, bowlPace, bowlVariation);
    }
  }, [aimCoords, bowlPace, bowlVariation, userIsBatting]);

  // Pause syncing
  useEffect(() => {
    engineRef.current?.setPaused(paused);
    if (paused) {
      soundEngine.stopAmbience();
      voiceCommentator.stop();
    } else {
      soundEngine.startAmbience();
    }
  }, [paused]);

  // Keyboard controls for batting, bowling, and pause
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setPaused((p) => !p);
        return;
      }
      if (paused) return;

      const key = e.key.toLowerCase();
      if (userIsBatting) {
        if (key === 'a' || key === '1') engineRef.current?.triggerBatShot('DEFEND');
        else if (key === 's' || key === '2' || e.key === ' ') {
          e.preventDefault();
          engineRef.current?.triggerBatShot('DRIVE');
        } else if (key === 'd' || key === '3') engineRef.current?.triggerBatShot('LOFT');
        else if (key === 'j' || key === '4') engineRef.current?.triggerBatShot('CUT');
        else if (key === 'k' || key === '5') engineRef.current?.triggerBatShot('PULL');
      } else {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          engineRef.current?.triggerBowlingAction();
        } else if (e.key === 'ArrowLeft' || key === 'a') {
          setAimCoords((c) => ({ ...c, x: Math.max(-1.25, c.x - 0.14) }));
        } else if (e.key === 'ArrowRight' || key === 'd') {
          setAimCoords((c) => ({ ...c, x: Math.min(1.25, c.x + 0.14) }));
        } else if (e.key === 'ArrowUp' || key === 'w') {
          setAimCoords((c) => ({ ...c, y: Math.min(10.2, c.y + 0.5) }));
        } else if (e.key === 'ArrowDown' || key === 's') {
          setAimCoords((c) => ({ ...c, y: Math.max(1.0, c.y - 0.5) }));
        }
      }
    };

    const handleBlur = () => {
      setPaused(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('blur', handleBlur);
    };
  }, [paused, userIsBatting]);

  const toggleCamera = () => {
    const next: CameraAngle = localCamera === 'bowler' ? 'batter' : 'bowler';
    setLocalCamera(next);
    onUpdateSettings({ ...settings, cameraAngle: next });
  };

  const toggleSound = () => {
    onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled });
  };

  const toggleVoice = () => {
    onUpdateSettings({ ...settings, voiceEnabled: !settings.voiceEnabled });
  };

  const strikerStats = activeInnings.batterStats[striker.id];
  const nonStrikerStats = activeInnings.batterStats[nonStriker.id];
  const bowlerStats = activeInnings.bowlerStats[currentBowler.id];
  const ballsRemaining = Math.max(0, activeInnings.maxBalls - activeInnings.legalBalls);
  const runsNeeded = targetScore !== null ? Math.max(0, targetScore - activeInnings.runs) : null;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#06110C] select-none">
      {/* 60FPS Isolated Broadcast Canvas */}
      <div ref={containerRef} className="relative flex-1 w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            soundEngine.unlock();
            if (!userIsBatting && phase === 'BOWL_AIM') {
              engineRef.current?.handleCanvasPointerAim(e.clientX, e.clientY);
            }
          }}
          className="block h-full w-full cursor-crosshair touch-none"
        />

        {/* Top Broadcast HUD Wrapper (pointer-events-none so >=85% canvas stays clear) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-2.5 sm:p-4">
          {/* Televised Broadcast Scorebug */}
          {isPractice ? (
            <div className="rounded-lg border border-white/15 bg-[#07130E]/90 px-3 py-2 text-xs text-white shadow-xl">
              <div className="flex items-center gap-2.5">
                <TeamEmblem team={batTeam} size={26} />
                <div>
                  <div className="font-display text-lg font-bold uppercase leading-none text-amber-300">
                    {customTeamLabel ?? batTeam.name} · Practice Nets
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-300 tabular-nums">
                    Runs {practiceStats.runsScored} · Balls {practiceStats.ballsFaced} · 4s {practiceStats.fours} · 6s {practiceStats.sixes} · Streak {practiceStats.streak}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-[78vw] sm:max-w-lg rounded-lg border border-amber-400/25 bg-[#060E1F]/92 px-3 py-2 text-white shadow-xl">
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-amber-300/90">
                {formatLabel} · {venue.name} · {venue.city}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <div className="flex items-center gap-2">
                  <TeamEmblem team={batTeam} size={26} />
                  <span className="font-display text-xl font-extrabold tracking-wide text-white">
                    {customTeamLabel ?? batTeam.shortCode}
                  </span>
                  <span className="font-display text-2xl font-extrabold text-amber-400 tabular-nums">
                    {activeInnings.runs}/{activeInnings.wickets}
                  </span>
                </div>

                <div className="text-xs font-semibold text-slate-300 tabular-nums">
                  OV {formatOvers(activeInnings.legalBalls)}/{session.config.overs}
                  <span className="mx-1.5 text-slate-500">·</span>
                  CRR {calcRunRate(activeInnings.runs, activeInnings.legalBalls)}
                </div>

                {runsNeeded !== null && targetScore !== null && (
                  <div className="text-xs font-bold text-emerald-300 tabular-nums">
                    Need {runsNeeded} off {ballsRemaining}b (Target {targetScore})
                  </div>
                )}
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-1.5 text-[11px] text-slate-300 tabular-nums">
                <span>
                  <strong className="text-white">
                    {userIsBatting && userShirtName ? userShirtName : striker.name.split(' ').pop()}*
                  </strong>{' '}
                  {strikerStats?.runs ?? 0}({strikerStats?.balls ?? 0})
                </span>
                <span className="hidden sm:inline text-slate-400">
                  {nonStriker.name.split(' ').pop()} {nonStrikerStats?.runs ?? 0}({nonStrikerStats?.balls ?? 0})
                </span>
                <span className="text-slate-500 hidden sm:inline">|</span>
                <span>
                  {currentBowler.name.split(' ').pop()} {bowlerStats?.wickets ?? 0}-{bowlerStats?.runsConceded ?? 0} ({formatOvers(bowlerStats?.ballsBowled ?? 0)})
                </span>
                {activeInnings.freeHitNext && (
                  <span className="font-bold text-amber-300">FREE HIT</span>
                )}
              </div>

              {/* This Over Ball Indicators */}
              {activeInnings.thisOver.length > 0 && (
                <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-bold tabular-nums">
                  <span className="text-slate-400">THIS OVER:</span>
                  {activeInnings.thisOver.map((b, i) => (
                    <span
                      key={i}
                      className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded px-1 ${
                        b === 'W'
                          ? 'bg-red-600 text-white'
                          : b === '6'
                          ? 'bg-amber-500 text-slate-950'
                          : b === '4'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-white/15 text-slate-200'
                      }`}
                    >
                      {b}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Top-Right Compact Controls */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleCamera}
              className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#07130E]/90 px-2.5 text-xs font-bold text-slate-200 hover:bg-white/15"
              title="Switch Camera Angle"
              aria-label="Switch Camera Angle"
            >
              <Camera className="h-4 w-4" />
              <span className="hidden md:inline">{localCamera === 'bowler' ? 'Bowler Cam' : 'Batter Cam'}</span>
            </button>

            <button
              type="button"
              onClick={() => setLocalTimeOfDay((t) => (t === 'day' ? 'night' : 'day'))}
              className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border border-white/15 bg-[#07130E]/90 text-slate-200 hover:bg-white/15"
              title="Toggle Day/Night"
              aria-label="Toggle Day/Night"
            >
              {localTimeOfDay === 'night' ? <Moon className="h-4 w-4 text-indigo-300" /> : <Sun className="h-4 w-4 text-amber-300" />}
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  voiceLanguage: settings.voiceLanguage === 'en' ? 'ur' : 'en',
                })
              }
              className="hidden sm:inline-flex min-h-[42px] min-w-[44px] items-center justify-center rounded-lg border border-white/15 bg-[#060E1F]/90 px-2.5 text-xs font-extrabold text-amber-300 hover:bg-white/15"
              title="Switch Commentary Language (English / Urdu)"
              aria-label="Switch Commentary Language"
            >
              {settings.voiceLanguage === 'ur' ? 'اردو' : 'EN'}
            </button>

            <button
              type="button"
              onClick={toggleVoice}
              className={`inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border border-white/15 px-2.5 text-xs font-bold hover:bg-white/15 ${
                settings.voiceEnabled
                  ? 'bg-[#060E1F]/90 text-amber-300'
                  : 'bg-[#060E1F]/90 text-slate-400'
              }`}
              title={settings.voiceEnabled ? 'Mute Voice Commentator' : 'Enable Voice Commentator'}
              aria-label={settings.voiceEnabled ? 'Mute voice commentator' : 'Enable voice commentator'}
            >
              {settings.voiceEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={toggleSound}
              className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border border-white/15 bg-[#060E1F]/90 text-slate-200 hover:bg-white/15"
              aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
            >
              {settings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenTutorial}
              className="hidden sm:inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border border-white/15 bg-[#07130E]/90 text-slate-200 hover:bg-white/15"
              aria-label="How to play"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setPaused(true)}
              className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border border-white/15 bg-[#07130E]/90 text-white hover:bg-white/15"
              aria-label="Pause match"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Broadcast Outcome Celebration Banner */}
        {banner && (
          <div className="pointer-events-none absolute inset-x-0 top-1/3 z-20 flex justify-center px-4">
            <div
              className={`rounded-xl border px-7 py-3.5 text-center shadow-2xl transition-all duration-150 ${
                banner.tone === 'gold'
                  ? 'border-amber-300 bg-amber-500 text-slate-950'
                  : banner.tone === 'emerald'
                  ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                  : banner.tone === 'crimson'
                  ? 'border-red-300 bg-red-600 text-white'
                  : 'border-white/25 bg-[#07130E]/95 text-white'
              }`}
            >
              <div className="font-display text-4xl font-extrabold uppercase tracking-wider sm:text-5xl">
                {banner.title}
              </div>
              <div className="text-xs font-bold uppercase tracking-wide opacity-90">
                {banner.subtitle}
              </div>
            </div>
          </div>
        )}

        {/* Commentary Ticker Strip */}
        <div className="pointer-events-none absolute bottom-2 left-1/2 z-10 -translate-x-1/2 px-3">
          <div className="max-w-md truncate rounded-md bg-[#07130E]/80 px-3 py-1 text-center text-[11px] font-medium text-slate-200">
            {isPractice ? practiceStats.lastFeedback : lastCommentary}
          </div>
        </div>
      </div>

      {/* Bottom Interactive Control Deck */}
      <div className="z-20 border-t border-white/15 bg-[#07130E] px-2.5 py-2.5 sm:px-6 sm:py-3">
        {userIsBatting ? (
          <div className="mx-auto max-w-4xl space-y-2">
            {isPractice && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 font-semibold">Bowler Pace:</span>
                  {(['FAST', 'MEDIUM', 'SPIN'] as BowlPace[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setBowlPace(p)}
                      className={`min-h-[34px] rounded-md px-2.5 text-xs font-bold ${
                        bowlPace === p ? 'bg-amber-500 text-slate-950' : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onExitToMenu}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-white/15 px-3 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Leave Nets</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
              {SHOT_BUTTONS.map((btn) => (
                <button
                  key={btn.shot}
                  type="button"
                  onPointerDown={() => {
                    soundEngine.unlock();
                    engineRef.current?.triggerBatShot(btn.shot);
                  }}
                  className="flex min-h-[54px] flex-col items-center justify-center rounded-xl border border-white/15 bg-white/10 px-1 py-2 text-white transition-transform hover:bg-amber-500 hover:text-slate-950 active:scale-95 active:bg-amber-400 active:text-slate-950"
                >
                  <span className="font-display text-base font-extrabold tracking-wide sm:text-xl">
                    {btn.label}
                  </span>
                  <span className="text-[10px] font-semibold opacity-75">
                    {settings.showKeyGuides ? `[${btn.keyHint}] · ${btn.sub}` : btn.sub}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* User Bowling Control Deck */
          <div className="mx-auto flex max-w-5xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-1 rounded-lg bg-white/5 p-1">
                {(['FAST', 'MEDIUM', 'SPIN'] as BowlPace[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    disabled={phase !== 'BOWL_AIM'}
                    onClick={() => {
                      setBowlPace(p);
                      setBowlVariation(p === 'SPIN' ? 'STOCK' : 'SWING');
                    }}
                    className={`min-h-[40px] rounded-md px-3 text-xs font-bold ${
                      bowlPace === p ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              <div className="flex gap-1 rounded-lg bg-white/5 p-1">
                {(bowlPace === 'SPIN'
                  ? (['STOCK', 'GOOGLY'] as BowlVariation[])
                  : (['SWING', 'YORKER', 'BOUNCER'] as BowlVariation[])
                ).map((v) => (
                  <button
                    key={v}
                    type="button"
                    disabled={phase !== 'BOWL_AIM'}
                    onClick={() => {
                      setBowlVariation(v);
                      if (v === 'YORKER') setAimCoords((c) => ({ ...c, y: 1.6 }));
                      if (v === 'BOUNCER') setAimCoords((c) => ({ ...c, y: 8.8 }));
                      if (v === 'SWING' || v === 'STOCK' || v === 'GOOGLY') {
                        setAimCoords((c) => ({ ...c, y: 5.4 }));
                      }
                    }}
                    className={`min-h-[40px] rounded-md px-2.5 text-[11px] font-bold ${
                      bowlVariation === v
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>

              <div className="hidden md:flex items-center gap-1 text-xs text-slate-400">
                <span>Tap pitch or Arrow Keys to aim</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                engineRef.current?.triggerBowlingAction();
              }}
              disabled={phase !== 'BOWL_AIM' && phase !== 'BOWL_METER'}
              className="min-h-[52px] rounded-xl bg-amber-500 px-8 font-display text-2xl font-extrabold uppercase tracking-wider text-slate-950 transition-all hover:bg-amber-400 active:scale-95 disabled:opacity-40"
            >
              {phase === 'BOWL_METER' ? 'RELEASE [SPACE]' : 'BOWL [SPACE]'}
            </button>
          </div>
        )}
      </div>

      {/* Pause Modal */}
      {paused && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#0A1D15] p-6 text-slate-100 shadow-2xl">
            <h2 className="font-display text-3xl font-extrabold uppercase text-white">
              Match Paused
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {batTeam.name} vs {bowlTeam.name}
            </p>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 font-bold text-slate-950 hover:bg-amber-400"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Resume Match</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPaused(false);
                  onRestartMatch();
                }}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/10 font-semibold text-white hover:bg-white/15"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Restart Match</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPaused(false);
                  onOpenSettings();
                }}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-amber-400/35 bg-amber-500/15 font-semibold text-amber-200 hover:bg-amber-500/25"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>Team, Bat, Ball & Ground Settings</span>
              </button>

              <button
                type="button"
                onClick={toggleCamera}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/10 font-semibold text-white hover:bg-white/15"
              >
                <Camera className="h-4 w-4" />
                <span>Camera: {localCamera === 'bowler' ? 'Behind Bowler' : 'Behind Batter'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenTutorial}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/10 font-semibold text-white hover:bg-white/15"
              >
                <HelpCircle className="h-4 w-4" />
                <span>How to Play</span>
              </button>

              <button
                type="button"
                onClick={onExitToMenu}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-red-400/30 bg-red-950/50 font-semibold text-red-200 hover:bg-red-900/60"
              >
                <LogOut className="h-4 w-4" />
                <span>Exit to Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
