import { Search } from 'lucide-react';
import React, { useEffect, useState } from 'react';

import faviconSvg from '/favicon.svg';
import CreditsDisplay from '@/components/custom/credits-display';
import TitlebarMenu from '@/components/custom/titlebar-menu';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAppRailVisible } from '@/hooks/use-app-rail';
import { useAppState } from '@/hooks/use-app-state';
import { useCommandPaletteStore } from '@/hooks/use-command-palette';
import { useHideTaskbar } from '@/hooks/use-hide-taskbar';
import { useInterviewLock } from '@/hooks/use-interview-lock';
import useIsStealthMode from '@/hooks/use-is-stealth-mode';
import { useT } from '@/i18n';
import { APP_NAME, isMac } from '@/lib/consts';
import { subscriptionOf } from '@/lib/subscription';
import { getElectron } from '@/lib/utils';

// WebkitAppRegion is an Electron-specific CSS property not included in React.CSSProperties
type DragStyle = React.CSSProperties & { WebkitAppRegion: 'drag' | 'no-drag' };
const DRAG: DragStyle = { WebkitAppRegion: 'drag' };
const NO_DRAG: DragStyle = { WebkitAppRegion: 'no-drag' };

// Traffic lights span x=7..59 logical px (3×12px buttons + 2×8px gaps + 7px offset).
// We keep 72 logical px clear (59px buttons + 13px breathing room).
// CSS padding = 72 / zoomFactor so it stays 72 logical px at any zoom level.
const TRAFFIC_LIGHT_LOGICAL_CLEAR = 72;

export default function Titlebar() {
  const t = useT();
  const isStealth = useIsStealthMode();

  const [zoomFactor, setZoomFactor] = useState(1);
  useEffect(() => {
    if (!isMac) return;
    const electron = getElectron();
    if (!electron) return;
    electron.zoom
      .getFactor()
      .then(setZoomFactor)
      .catch(() => {});
    return electron.zoom.onChange((percent) => setZoomFactor(percent / 100));
  }, []);

  const macPaddingLeft = isMac ? Math.ceil(TRAFFIC_LIGHT_LOGICAL_CLEAR / zoomFactor) : undefined;

  const handleMinimize = () => window.electronAPI?.minimize();
  const handleMaximize = () => window.electronAPI?.maximize();
  const handleClose = () => window.electronAPI?.close();

  const { appState } = useAppState();
  const openCommandPalette = useCommandPaletteStore((s) => s.setOpen);

  // Both titlebar controls go dead for the length of an interview, live or mock. Almost
  // everything either of them offers is a navigation, and navigating off the interview screen is
  // refused anyway (`useInterviewNavigationLock`) - so leaving them live meant a palette whose
  // entries silently did nothing and a menu of items that were either disabled or a dead end.
  // Disabled at the trigger rather than entry by entry, because the honest answer for the whole
  // surface is the same one.
  const { locked } = useInterviewLock();

  // No taskbar icon to restore from, and main refuses minimize in this mode too.
  const { enabled: minimizeBlocked } = useHideTaskbar();

  // The rail carries the same menu at its foot, so the titlebar copy would be a duplicate.
  const railVisible = useAppRailVisible();

  if (isStealth) return null;

  return (
    <>
      <div
        id="titlebar"
        style={{ ...DRAG, paddingLeft: macPaddingLeft }}
        className="flex items-center gap-3 h-9 pr-1 pl-1 select-none bg-card border-b border-border"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2 px-1">
          {!isMac && (
            <>
              <img src={faviconSvg} alt="" className="h-5 w-5 shrink-0" />
              {/* One line, and gone on a narrow window: wrapping put the name on three lines under
                  the plan chips, and the logo already says whose window this is. */}
              <div
                className="hidden truncate whitespace-nowrap text-sm font-medium min-[560px]:block"
                style={DRAG}
              >
                {APP_NAME}
              </div>
            </>
          )}
        </div>

        {appState?.isLoggedIn && appState?.credits !== undefined && (
          <CreditsDisplay
            credits={appState.credits ?? 0}
            subscription={subscriptionOf(appState)}
            creditsPerMinute={appState.creditsPerMinute}
            style={DRAG}
          />
        )}

        <div className="ml-auto flex items-center gap-1" style={NO_DRAG}>
          {appState?.isLoggedIn && appState?.credits !== undefined && (
            <>
              <hr className="h-6 border border-border" />
            </>
          )}

          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex" style={NO_DRAG}>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => openCommandPalette(true)}
                  aria-label={t.titlebar.openCommandPalette}
                  disabled={locked}
                >
                  <Search className="h-4 w-4" />
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {locked ? (
                <p>{t.titlebar.unavailableDuringInterview}</p>
              ) : (
                <p>{t.common.withCombo(t.titlebar.searchActions, `${isMac ? '⌘' : 'Ctrl+'}K`)}</p>
              )}
            </TooltipContent>
          </Tooltip>

          {!railVisible && <TitlebarMenu style={NO_DRAG} disabled={locked} />}

          {!isMac && (
            <>
              {!minimizeBlocked && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={handleMinimize}
                      aria-label={t.titlebar.minimize}
                      className="h-7 w-8 flex items-center justify-center rounded hover:bg-muted pointer-events-auto"
                      style={NO_DRAG}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path d="M5 12h14" strokeLinecap="round" />
                      </svg>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{t.titlebar.minimize}</p>
                  </TooltipContent>
                </Tooltip>
              )}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={handleMaximize}
                    aria-label={t.titlebar.maximize}
                    className="h-7 w-8 flex items-center justify-center rounded hover:bg-muted pointer-events-auto"
                    style={NO_DRAG}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <rect x="4" y="4" width="16" height="16" rx="1" />
                    </svg>
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t.titlebar.maximize}</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={handleClose}
                    aria-label={t.titlebar.close}
                    className="h-7 w-8 flex items-center justify-center rounded hover:bg-destructive/50 pointer-events-auto"
                    style={NO_DRAG}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path d="M6 6l12 12M6 18L18 6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t.titlebar.close}</p>
                </TooltipContent>
              </Tooltip>
            </>
          )}
        </div>
      </div>
    </>
  );
}
