import React from 'react';
import { X, Crosshair, Zap, Shield } from 'lucide-react';

interface TutorialModalProps {
  onClose: () => void;
}

export const TutorialModal: React.FC<TutorialModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-xl rounded-2xl border border-white/15 bg-[#0A1D15] p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-amber-300">
            How to Play Cricket Championship
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-lg p-2 text-slate-300 hover:bg-white/10"
            aria-label="Close tutorial"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm text-slate-200">
          <div className="flex gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
            <Zap className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <div className="font-bold text-white">1. Batting & Shot Timing</div>
              <p className="mt-0.5 text-xs text-slate-300">
                Watch the bowler run in and track the <strong>Shot Timing</strong> bar at the top. Tap a shot button (or press keys <strong>A, S, D, J, K</strong>) as the white cursor hits the green/gold sweet spot!
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <div className="font-bold text-white">2. Match Your Shot to the Ball</div>
              <p className="mt-0.5 text-xs text-slate-300">
                <strong>DEFEND (A):</strong> Safe block on yorkers · <strong>DRIVE (S):</strong> Classic full-ball boundary · <strong>LOFT (D):</strong> Clear the rope for 6 · <strong>CUT (J):</strong> Slash wide deliveries · <strong>PULL (K):</strong> Hook short balls.
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
            <Crosshair className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
            <div>
              <div className="font-bold text-white">3. Bowling & Aiming</div>
              <p className="mt-0.5 text-xs text-slate-300">
                Choose <strong>FAST, MEDIUM, or SPIN</strong>, tap the pitch (or use arrow keys / presets) to place your target marker, then tap <strong>BOWL (Space)</strong> once to start the meter and again in the green zone for pinpoint swing or spin!
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 min-h-[48px] w-full rounded-lg bg-amber-500 font-bold text-slate-950 hover:bg-amber-400"
        >
          Ready to Play
        </button>
      </div>
    </div>
  );
};
