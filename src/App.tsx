import React, { Component, ErrorInfo, ReactNode, useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { voiceCommentator } from './audio/voiceCommentator';
import { InningsBreakScreen } from './components/InningsBreakScreen';
import { MatchView } from './components/MatchView';
import { OfflineAndUpdateBanner } from './components/PWAInstallButton';
import { PracticeSetupScreen } from './components/PracticeSetupScreen';
import { QuickSetupScreen } from './components/QuickSetupScreen';
import { ResultScreen } from './components/ResultScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { TitleScreen } from './components/TitleScreen';
import { TossScreen } from './components/TossScreen';
import { TournamentHub } from './components/TournamentHub';
import { TutorialModal } from './components/TutorialModal';
import { getTeamById, TEAMS } from './data/teams';
import {
  createInnings,
  createMatchSession,
  finalizeMatchResult,
} from './game/matchLogic';
import {
  createTournament,
  getNextUserFixture,
  recordTournamentMatchResult,
} from './game/tournamentLogic';
import {
  BatterStats,
  BowlPace,
  BowlerStats,
  CareerStats,
  Difficulty,
  GameSettings,
  InningsState,
  MatchConfig,
  MatchFormat,
  MatchSession,
  MatchTime,
  OversOption,
  ScreenRoute,
  TournamentFixture,
  TournamentState,
} from './types/cricket';
import {
  hydrateFromIndexedDB,
  loadCareerStats,
  loadSettings,
  loadTournament,
  saveCareerStats,
  saveSettings,
  saveTournament,
} from './utils/storage';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class GameErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected game error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Cricket Championship Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#050A14] p-6 text-center text-white">
          <h1 className="font-display text-3xl font-bold text-amber-400">
            Match Interrupted
          </h1>
          <p className="mt-2 max-w-md text-sm text-slate-300">
            {this.state.message}. Your saved tournament progress and settings remain safe on this device.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 min-h-[46px] rounded-lg bg-amber-500 px-6 font-bold text-slate-950 hover:bg-amber-400"
          >
            Reload Game
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppContent() {
  const [booting, setBooting] = useState(true);
  const [screen, setScreen] = useState<ScreenRoute>('title');
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [career, setCareer] = useState<CareerStats>(() => loadCareerStats());
  const [tournament, setTournament] = useState<TournamentState | null>(() => loadTournament());

  const [pendingConfig, setPendingConfig] = useState<MatchConfig | null>(null);
  const [activeSession, setActiveSession] = useState<MatchSession | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);
  const [settingsReturnRoute, setSettingsReturnRoute] = useState<ScreenRoute>('title');
  const [quickFormat, setQuickFormat] = useState<'odi_50' | 't20' | 'test'>('t20');

  // Hydrate offline IndexedDB backup if needed & verify readiness
  useEffect(() => {
    let active = true;
    void hydrateFromIndexedDB().then((restored) => {
      if (!active) return;
      if (restored.settings) setSettings(restored.settings);
      if (restored.tournament !== undefined) setTournament(restored.tournament);
      if (restored.career) setCareer(restored.career);
    });

    soundEngine.configure(settings.soundEnabled, settings.ambienceEnabled, settings.volume);
    voiceCommentator.setEnabled(settings.soundEnabled && settings.voiceEnabled);
    voiceCommentator.setLanguage(settings.voiceLanguage);
    const t = setTimeout(() => setBooting(false), 380);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    soundEngine.configure(settings.soundEnabled, settings.ambienceEnabled, settings.volume);
    voiceCommentator.setEnabled(settings.soundEnabled && settings.voiceEnabled);
    voiceCommentator.setLanguage(settings.voiceLanguage);
    saveSettings(settings);
    if (activeSession) {
      setActiveSession((prev) =>
        prev
          ? {
              ...prev,
              config: {
                ...prev.config,
                stadiumId: settings.defaultStadiumId,
                ballColor: settings.ballColor,
                batStyle: settings.batStyle,
                customTeamName: settings.customTeamName,
                customShirtName: settings.customShirtName,
              },
            }
          : prev
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings]);

  const handlePlayNow = () => {
    soundEngine.playClick();
    if (tournament && tournament.stage !== 'completed') {
      const nextFix = getNextUserFixture(tournament);
      if (nextFix) {
        handlePlayTournamentFixture(nextFix);
        return;
      }
    }
    const userTeam = getTeamById(settings.preferredTeamId);
    const oppTeam = TEAMS.find((t) => t.id !== userTeam.id) ?? TEAMS[1];
    // Instant Quick Match kickoff
    setPendingConfig({
      mode: 'quick',
      format: settings.defaultOvers === 50 ? 'odi_50' : 't20',
      userTeamId: userTeam.id,
      opponentTeamId: oppTeam.id,
      overs: settings.defaultOvers,
      timeOfDay: settings.defaultTimeOfDay,
      difficulty: settings.difficulty,
      stadiumId: settings.defaultStadiumId,
      customTeamName: settings.customTeamName,
      customShirtName: settings.customShirtName,
      ballColor: settings.ballColor,
      batStyle: settings.batStyle,
    });
    setScreen('toss');
  };

  const handleStartQuickMatch = (
    userTeamId: string,
    opponentTeamId: string,
    overs: OversOption,
    timeOfDay: MatchTime,
    difficulty: Difficulty,
    stadiumId: string,
    format: Extract<MatchFormat, 'odi_50' | 't20' | 'test'>
  ) => {
    soundEngine.playClick();
    setSettings((s) => ({ ...s, preferredTeamId: userTeamId, defaultStadiumId: stadiumId }));
    setPendingConfig({
      mode: 'quick',
      format,
      userTeamId,
      opponentTeamId,
      overs,
      timeOfDay,
      difficulty,
      stadiumId,
      customTeamName: settings.customTeamName,
      customShirtName: settings.customShirtName,
      ballColor: settings.ballColor,
      batStyle: settings.batStyle,
    });
    setScreen('toss');
  };

  const handleStartPractice = (
    userTeamId: string,
    pace: BowlPace,
    timeOfDay: MatchTime,
    difficulty: Difficulty,
    stadiumId: string
  ) => {
    soundEngine.playClick();
    setSettings((s) => ({ ...s, preferredTeamId: userTeamId, defaultStadiumId: stadiumId }));
    const opponent = TEAMS.find((t) => t.id !== userTeamId) ?? TEAMS[1];
    const cfg: MatchConfig = {
      mode: 'practice',
      userTeamId,
      opponentTeamId: opponent.id,
      overs: 10,
      timeOfDay,
      difficulty,
      practiceBowlerPace: pace,
      stadiumId,
      customTeamName: settings.customTeamName,
      customShirtName: settings.customShirtName,
      ballColor: settings.ballColor,
      batStyle: settings.batStyle,
    };
    const session = createMatchSession(cfg, userTeamId, true);
    setPendingConfig(cfg);
    setActiveSession(session);
    setScreen('match');
    if (!settings.tutorialSeen) {
      setShowTutorial(true);
      setSettings((s) => ({ ...s, tutorialSeen: true }));
    }
  };

  const handleChangeTeamFromSettings = (newTeamId: string) => {
    setSettings((s) => ({ ...s, preferredTeamId: newTeamId }));

    if (!activeSession || activeSession.config.mode === 'tournament') return;
    const oldUserId = activeSession.config.userTeamId;
    if (oldUserId === newTeamId) return;

    const nextOppId =
      activeSession.config.opponentTeamId === newTeamId
        ? oldUserId
        : activeSession.config.opponentTeamId;

    const mapTeamId = (id: string) =>
      id === oldUserId ? newTeamId : id === newTeamId ? nextOppId : id;

    const remapInnings = (inn: InningsState | null): InningsState | null => {
      if (!inn) return null;
      const newBatId = mapTeamId(inn.battingTeamId);
      const newBowlId = mapTeamId(inn.bowlingTeamId);
      const oldBatTeam = getTeamById(inn.battingTeamId);
      const newBatTeam = getTeamById(newBatId);
      const oldBowlTeam = getTeamById(inn.bowlingTeamId);
      const newBowlTeam = getTeamById(newBowlId);

      const batterStats: Record<string, BatterStats> = {};
      newBatTeam.players.forEach((p, idx) => {
        const prevPlayer = oldBatTeam.players[idx];
        const prevStat = prevPlayer ? inn.batterStats[prevPlayer.id] : undefined;
        batterStats[p.id] = prevStat
          ? { ...prevStat, playerId: p.id, name: p.name }
          : {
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

      const bowlerStats: Record<string, BowlerStats> = {};
      newBowlTeam.players.forEach((p, idx) => {
        const prevPlayer = oldBowlTeam.players[idx];
        const prevStat = prevPlayer ? inn.bowlerStats[prevPlayer.id] : undefined;
        bowlerStats[p.id] = prevStat
          ? { ...prevStat, playerId: p.id, name: p.name, pace: p.bowlingPace }
          : {
              playerId: p.id,
              name: p.name,
              ballsBowled: 0,
              runsConceded: 0,
              wickets: 0,
              pace: p.bowlingPace,
            };
      });

      return {
        ...inn,
        battingTeamId: newBatId,
        bowlingTeamId: newBowlId,
        batterStats,
        bowlerStats,
      };
    };

    setActiveSession({
      ...activeSession,
      config: {
        ...activeSession.config,
        userTeamId: newTeamId,
        opponentTeamId: nextOppId,
      },
      tossWinnerId: mapTeamId(activeSession.tossWinnerId),
      innings: [remapInnings(activeSession.innings[0])!, remapInnings(activeSession.innings[1])],
    });
  };

  const handleCreateTournament = (
    userTeamId: string,
    overs: OversOption,
    timeOfDay: MatchTime,
    difficulty: Difficulty
  ) => {
    soundEngine.playClick();
    const cup = createTournament(userTeamId, overs, timeOfDay, difficulty);
    setTournament(cup);
    saveTournament(cup);
  };

  const handlePlayTournamentFixture = (fixture: TournamentFixture) => {
    if (!tournament) return;
    soundEngine.playClick();
    const opponentId =
      fixture.teamAId === tournament.userTeamId ? fixture.teamBId : fixture.teamAId;
    setPendingConfig({
      mode: 'tournament',
      format: 'world_cup',
      userTeamId: tournament.userTeamId,
      opponentTeamId: opponentId,
      overs: tournament.overs,
      timeOfDay: tournament.timeOfDay,
      difficulty: tournament.difficulty,
      tournamentStage: fixture.stage,
      tournamentMatchId: fixture.id,
    });
    setScreen('toss');
  };

  const handleCompleteToss = (tossWinnerId: string, userBatsFirst: boolean) => {
    if (!pendingConfig) return;
    soundEngine.playClick();
    const session = createMatchSession(pendingConfig, tossWinnerId, userBatsFirst);
    setActiveSession(session);
    setScreen('match');
    if (!settings.tutorialSeen) {
      setShowTutorial(true);
      setSettings((s) => ({ ...s, tutorialSeen: true }));
    }
  };

  const handleInningsComplete = (completed: MatchSession) => {
    setActiveSession(completed);
    setScreen('innings_break');
  };

  const handleStartSecondInnings = () => {
    if (!activeSession) return;
    soundEngine.playClick();
    const inn1 = activeSession.innings[0];
    const secondInn = createInnings(
      inn1.bowlingTeamId,
      inn1.battingTeamId,
      activeSession.config.overs
    );
    setActiveSession({
      ...activeSession,
      currentInningsIndex: 1,
      innings: [inn1, secondInn],
    });
    setScreen('match');
  };

  const handleMatchComplete = (completed: MatchSession) => {
    const finalized = finalizeMatchResult(completed);
    setActiveSession(finalized);

    const userWon = finalized.winnerTeamId === finalized.config.userTeamId;
    const userInn =
      finalized.innings[0].battingTeamId === finalized.config.userTeamId
        ? finalized.innings[0]
        : finalized.innings[1];
    const bowlInn =
      finalized.innings[0].bowlingTeamId === finalized.config.userTeamId
        ? finalized.innings[0]
        : finalized.innings[1];

    const userRuns = userInn?.runs ?? 0;
    const userSixes = userInn
      ? Object.values(userInn.batterStats).reduce((s, b) => s + b.sixes, 0)
      : 0;
    const userWickets = bowlInn?.wickets ?? 0;

    let wonCupNow = false;
    if (
      finalized.config.mode === 'tournament' &&
      finalized.config.tournamentMatchId &&
      tournament
    ) {
      const fixture = tournament.fixtures.find(
        (f) => f.id === finalized.config.tournamentMatchId
      );
      if (fixture) {
        const innA =
          finalized.innings[0].battingTeamId === fixture.teamAId
            ? finalized.innings[0]
            : finalized.innings[1];
        const innB =
          finalized.innings[0].battingTeamId === fixture.teamBId
            ? finalized.innings[0]
            : finalized.innings[1];

        const nextCup = recordTournamentMatchResult(
          tournament,
          fixture.id,
          finalized.winnerTeamId ?? finalized.config.userTeamId,
          innA?.runs ?? 0,
          innA?.legalBalls ?? finalized.config.overs * 6,
          innB?.runs ?? 0,
          innB?.legalBalls ?? finalized.config.overs * 6,
          finalized.resultSummary
        );
        wonCupNow =
          nextCup.stage === 'completed' &&
          nextCup.championTeamId === finalized.config.userTeamId;
        setTournament(nextCup);
        saveTournament(nextCup);
      }
    }

    const nextCareer: CareerStats = {
      matchesPlayed: career.matchesPlayed + 1,
      matchesWon: career.matchesWon + (userWon ? 1 : 0),
      worldCupsWon: career.worldCupsWon + (wonCupNow ? 1 : 0),
      totalRunsScored: career.totalRunsScored + userRuns,
      totalSixes: career.totalSixes + userSixes,
      totalWicketsTaken: career.totalWicketsTaken + userWickets,
      highScoreInnings: Math.max(career.highScoreInnings, userRuns),
    };
    setCareer(nextCareer);
    saveCareerStats(nextCareer);

    setScreen('result');
  };

  const handleRestartMatch = () => {
    if (!activeSession) return;
    const fresh = createMatchSession(
      activeSession.config,
      activeSession.tossWinnerId,
      activeSession.userBatsFirst
    );
    setActiveSession(fresh);
    setScreen('match');
  };

  if (booting) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#050A14] text-white">
        <img
          src="/icon-192.png"
          alt="Cricket World Cup Championship"
          className="h-20 w-20 rounded-2xl border-2 border-amber-400/70 shadow-xl"
        />
        <div className="mt-4 h-1.5 w-44 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-amber-400" />
        </div>
        <h1 className="font-display mt-3 text-2xl font-extrabold uppercase tracking-wider text-amber-300">
          Cricket World Cup Championship
        </h1>
        <p className="mt-1 text-xs text-slate-400">Loading offline stadium & squads...</p>
      </div>
    );
  }

  return (
    <div className="h-full w-full overflow-hidden bg-[#050A14]">
      {screen === 'title' && (
        <TitleScreen
          career={career}
          tournament={tournament}
          settings={settings}
          onPlayNow={handlePlayNow}
          onWorldCup={() => {
            soundEngine.playClick();
            setScreen('tournament_hub');
          }}
          onSelectFormat={(fmt) => {
            soundEngine.playClick();
            setQuickFormat(fmt);
            setScreen('quick_setup');
          }}
          onPractice={() => {
            soundEngine.playClick();
            setScreen('practice_setup');
          }}
          onSettings={() => {
            soundEngine.playClick();
            setSettingsReturnRoute('title');
            setScreen('settings');
          }}
          onTutorial={() => {
            soundEngine.playClick();
            setShowTutorial(true);
          }}
          onToggleSound={() =>
            setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))
          }
        />
      )}

      {screen === 'quick_setup' && (
        <QuickSetupScreen
          initialFormat={quickFormat}
          defaultTeamId={settings.preferredTeamId}
          defaultStadiumId={settings.defaultStadiumId}
          defaultOvers={settings.defaultOvers}
          defaultTime={settings.defaultTimeOfDay}
          defaultDifficulty={settings.difficulty}
          onBack={() => setScreen('title')}
          onStartMatch={handleStartQuickMatch}
        />
      )}

      {screen === 'practice_setup' && (
        <PracticeSetupScreen
          defaultTeamId={settings.preferredTeamId}
          defaultStadiumId={settings.defaultStadiumId}
          defaultTime={settings.defaultTimeOfDay}
          defaultDifficulty={settings.difficulty}
          onBack={() => setScreen('title')}
          onStartPractice={handleStartPractice}
        />
      )}

      {screen === 'tournament_hub' && (
        <TournamentHub
          tournament={tournament}
          defaultTeamId={settings.preferredTeamId}
          defaultOvers={settings.defaultOvers}
          defaultTime={settings.defaultTimeOfDay}
          defaultDifficulty={settings.difficulty}
          onBack={() => setScreen('title')}
          onCreateTournament={handleCreateTournament}
          onResetTournament={() => {
            setTournament(null);
            saveTournament(null);
          }}
          onPlayFixture={handlePlayTournamentFixture}
        />
      )}

      {screen === 'toss' && pendingConfig && (
        <TossScreen
          config={pendingConfig}
          onBack={() =>
            setScreen(
              pendingConfig.mode === 'tournament' ? 'tournament_hub' : 'quick_setup'
            )
          }
          onCompleteToss={handleCompleteToss}
        />
      )}

      {screen === 'match' && activeSession && (
        <MatchView
          session={activeSession}
          settings={settings}
          isPractice={activeSession.config.mode === 'practice'}
          onUpdateSession={setActiveSession}
          onInningsComplete={handleInningsComplete}
          onMatchComplete={handleMatchComplete}
          onRestartMatch={handleRestartMatch}
          onExitToMenu={() => {
            setActiveSession(null);
            setScreen(
              pendingConfig?.mode === 'tournament' ? 'tournament_hub' : 'title'
            );
          }}
          onUpdateSettings={setSettings}
          onOpenTutorial={() => setShowTutorial(true)}
          onOpenSettings={() => {
            soundEngine.playClick();
            setSettingsReturnRoute('match');
            setScreen('settings');
          }}
        />
      )}

      {screen === 'innings_break' && activeSession && (
        <InningsBreakScreen
          session={activeSession}
          onStartSecondInnings={handleStartSecondInnings}
        />
      )}

      {screen === 'result' && activeSession && (
        <ResultScreen
          session={activeSession}
          onPlayAgain={() => {
            if (pendingConfig) setScreen('toss');
          }}
          onContinueTournament={
            activeSession.config.mode === 'tournament'
              ? () => setScreen('tournament_hub')
              : undefined
          }
          onMainMenu={() => {
            setActiveSession(null);
            setScreen('title');
          }}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen
          settings={settings}
          isMidMatch={settingsReturnRoute === 'match' && Boolean(activeSession)}
          onUpdateSettings={setSettings}
          onChangeTeam={handleChangeTeamFromSettings}
          onBack={() => setScreen(settingsReturnRoute)}
          onOpenTutorial={() => setShowTutorial(true)}
        />
      )}

      {showTutorial && <TutorialModal onClose={() => setShowTutorial(false)} />}
      <OfflineAndUpdateBanner />
    </div>
  );
}

export default function App() {
  return (
    <GameErrorBoundary>
      <AppContent />
    </GameErrorBoundary>
  );
}
