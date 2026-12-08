import React, { useState } from 'react';
import { ArrowLeft, Coins } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getTeamById } from '../data/teams';
import { MatchConfig } from '../types/cricket';
import { TeamEmblem } from './TeamEmblem';

interface TossScreenProps {
  config: MatchConfig;
  onBack: () => void;
  onCompleteToss: (tossWinnerId: string, userBatsFirst: boolean) => void;
}

export const TossScreen: React.FC<TossScreenProps> = ({
  config,
  onBack,
  onCompleteToss,
}) => {
  const userTeam = getTeamById(config.userTeamId);
  const oppTeam = getTeamById(config.opponentTeamId);

  const [flipping, setFlipping] = useState(false);
  const [tossResult, setTossResult] = useState<{
    call: 'HEADS' | 'TAILS';
    landed: 'HEADS' | 'TAILS';
    userWon: boolean;
    aiBatsFirst?: boolean;
  } | null>(null);

  const handleCall = (call: 'HEADS' | 'TAILS') => {
    if (flipping || tossResult) return;
    soundEngine.playCoinFlip();
    setFlipping(true);

    setTimeout(() => {
      const landed: 'HEADS' | 'TAILS' = Math.random() < 0.5 ? 'HEADS' : 'TAILS';
      const userWon = call === landed;
      const aiChoiceBat = Math.random() < 0.55;
      setFlipping(false);
      setTossResult({
        call,
        landed,
        userWon,
        aiBatsFirst: !userWon ? !aiChoiceBat : undefined,
      });
    }, 850);
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#081510] text-slate-100">
      <header className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-300 hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
          Match Coin Toss
        </h2>
        <div className="w-16" />
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-6">
        <div className="w-full max-w-lg rounded-2xl border border-white/12 bg-white/[0.04] p-6 text-center shadow-2xl">
          <div className="flex items-center justify-center gap-6">
            <div className="flex flex-col items-center gap-1.5">
              <TeamEmblem team={userTeam} size={52} />
              <span className="font-display text-xl font-bold text-white">{userTeam.name}</span>
              <span className="text-xs text-amber-300">YOU</span>
            </div>

            <div className="font-display text-2xl font-bold text-slate-400">VS</div>

            <div className="flex flex-col items-center gap-1.5">
              <TeamEmblem team={oppTeam} size={52} />
              <span className="font-display text-xl font-bold text-white">{oppTeam.name}</span>
              <span className="text-xs text-emerald-300">CPU</span>
            </div>
          </div>

          <div className="mt-4 text-xs text-slate-400">
            {config.format === 'test'
              ? 'TEST MATCH'
              : config.format === 'odi_50'
              ? '50-50 ODI'
              : config.format === 'world_cup'
              ? 'WORLD CUP'
              : 'T20'}{' '}
            · {config.overs} Overs per Innings · {config.timeOfDay === 'night' ? 'Night Floodlights' : 'Day Match'}
          </div>

          <div className="my-7 flex justify-center">
            <div
              className={`flex h-24 w-24 items-center justify-center rounded-full border-4 border-amber-400 bg-gradient-to-br from-amber-300 to-amber-600 text-slate-950 shadow-xl transition-transform duration-700 ${
                flipping ? 'animate-spin scale-110' : ''
              }`}
            >
              {tossResult ? (
                <span className="font-display text-xl font-extrabold">{tossResult.landed}</span>
              ) : (
                <Coins className="h-10 w-10" />
              )}
            </div>
          </div>

          {!tossResult && !flipping && (
            <div>
              <p className="mb-4 text-sm font-medium text-slate-200">
                Call the toss to decide who bats or bowls first.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleCall('HEADS')}
                  className="min-h-[50px] rounded-lg bg-amber-500 font-bold text-slate-950 hover:bg-amber-400"
                >
                  Call HEADS
                </button>
                <button
                  type="button"
                  onClick={() => handleCall('TAILS')}
                  className="min-h-[50px] rounded-lg border border-white/20 bg-white/10 font-bold text-white hover:bg-white/15"
                >
                  Call TAILS
                </button>
              </div>
            </div>
          )}

          {flipping && (
            <p className="text-sm font-semibold text-amber-300">Coin is in the air...</p>
          )}

          {tossResult && tossResult.userWon && (
            <div className="space-y-4">
              <div className="text-base font-bold text-emerald-300">
                You won the toss! Choose your opening role:
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onCompleteToss(userTeam.id, true)}
                  className="min-h-[52px] rounded-lg bg-amber-500 font-bold text-slate-950 hover:bg-amber-400"
                >
                  Bat First
                </button>
                <button
                  type="button"
                  onClick={() => onCompleteToss(userTeam.id, false)}
                  className="min-h-[52px] rounded-lg bg-emerald-500 font-bold text-slate-950 hover:bg-emerald-400"
                >
                  Bowl First
                </button>
              </div>
            </div>
          )}

          {tossResult && !tossResult.userWon && (
            <div className="space-y-4">
              <div className="text-base font-bold text-slate-200">
                {oppTeam.name} won the toss and elected to{' '}
                <span className="text-amber-300">
                  {tossResult.aiBatsFirst ? 'BOWL FIRST' : 'BAT FIRST'}
                </span>
                .
              </div>
              <button
                type="button"
                onClick={() => onCompleteToss(oppTeam.id, Boolean(tossResult.aiBatsFirst))}
                className="min-h-[52px] w-full rounded-lg bg-amber-500 font-bold text-slate-950 hover:bg-amber-400"
              >
                Take the Field
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
