import React, { useState } from 'react';
import { Download, Monitor, RefreshCw, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall, useServiceWorkerUpdate } from '../pwa/usePWA';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleInstallClick()}
        className={`inline-flex items-center justify-center gap-2 rounded-lg font-bold transition-all active:scale-[0.98] whitespace-nowrap shrink-0 ${
          isInstallable
            ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-lg hover:from-amber-300 hover:to-amber-400'
            : 'border border-amber-400/40 bg-blue-950/70 text-amber-200 hover:bg-blue-900/80'
        } ${compact ? 'px-3 py-2 text-xs min-h-[42px]' : 'px-4 py-2.5 text-sm min-h-[44px]'}`}
      >
        <Download className="h-4 w-4" />
        <span>{isInstallable ? 'Install Game App' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-amber-400/30 bg-[#070F1F] p-6 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icon-192.png"
                  alt="Cricket World Cup Championship icon"
                  className="h-10 w-10 rounded-lg border border-amber-400/40 object-cover"
                />
                <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-amber-300">
                  Install Cricket Cup
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] rounded-lg p-2 text-slate-300 hover:bg-white/10"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-slate-300">
              {isIOS ? (
                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <div className="mb-1 flex items-center gap-2 font-bold text-white">
                    <Smartphone className="h-4 w-4 text-amber-400" />
                    <span>iPhone & iPad (Safari)</span>
                  </div>
                  <p>
                    1. Tap the <strong>Share</strong> icon in Safari.<br />
                    2. Tap <strong>Add to Home Screen</strong> to install standalone.
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                    <div className="mb-1 flex items-center gap-2 font-bold text-white">
                      <Smartphone className="h-4 w-4 text-amber-400" />
                      <span>Android (Chrome / Edge)</span>
                    </div>
                    <p>
                      Open the deployed HTTPS app link directly in Chrome, tap the browser menu <strong>(⋮)</strong>, and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                    <div className="mb-1 flex items-center gap-2 font-bold text-white">
                      <Monitor className="h-4 w-4 text-blue-400" />
                      <span>Windows Laptop (Chrome / Edge)</span>
                    </div>
                    <p>
                      Click the <strong>Install</strong> icon on the right side of the browser address bar (or Menu → <strong>Apps → Install this site as an app</strong>) to add Cricket World Cup Championship to your Start Menu and Desktop.
                    </p>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 min-h-[46px] w-full rounded-lg bg-amber-500 font-bold text-slate-950 hover:bg-amber-400"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineAndUpdateBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { needRefresh, applyUpdate } = useServiceWorkerUpdate();

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded-lg border border-amber-400/35 bg-[#070E1C]/95 px-3 py-2 text-xs font-medium text-amber-200 shadow-lg"
        >
          <WifiOff className="h-3.5 w-3.5 text-amber-400" />
          <span>Offline Mode · Saved data & cached gameplay active</span>
        </div>
      )}

      {needRefresh && (
        <div className="fixed top-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-lg border border-blue-400/40 bg-[#081326] px-4 py-2.5 text-xs font-semibold text-white shadow-2xl">
          <span>New game update ready</span>
          <button
            type="button"
            onClick={applyUpdate}
            className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Update Now</span>
          </button>
        </div>
      )}
    </>
  );
};
