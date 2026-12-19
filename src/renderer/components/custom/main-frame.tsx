import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { useAliasMicrophoneMigration } from '@/hooks/use-alias-microphone-migration';
import { RAIL_ROUTES, useAppRailVisible } from '@/hooks/use-app-rail';
import { useAppState } from '@/hooks/use-app-state';
import { useAssistantService } from '@/hooks/use-assistant-service';
import { useConfigStore } from '@/hooks/use-config-store';
import { useHotkeyHelp } from '@/hooks/use-hotkey-help';
import { MainContainerContext } from '@/hooks/use-main-container';
import { useOnboardingDismissed } from '@/hooks/use-onboarding-dismissed';
import usePointerLockGuard from '@/hooks/use-pointer-lock-guard';
import { useSubscriptionExpiryWarning } from '@/hooks/use-subscription-expiry-warning';
import { useUiLanguageSync } from '@/i18n';
import { RunningState } from '@/types/app-state';
import type { PushNotification } from '@/types/push-notification';

import AppRail from './app-rail';
import { CommandPalette } from './command-palette';
import { HotkeyCheatsheetDialog } from './hotkey-cheatsheet';
import SaveHistoryDialog from './save-history-dialog';
import Titlebar from './titlebar';
import { UpdateNotification } from './update-notification';

export default function MainFrame({ children }: { children: React.ReactNode }) {
  usePointerLockGuard();

  const [hotkeyHelpOpen, setHotkeyHelpOpen] = useHotkeyHelp();

  // Mirrors the chosen UI language onto `document.lang` and into the paint-time cache the next
  // launch reads before the config store has answered. Here rather than in a provider because
  // the strings themselves need no context - `useT` reads the config store directly - and this
  // is the one component mounted for every route.
  useUiLanguageSync();

  // Here for the same reason: an expiring subscription is worth saying on whatever screen is up.
  useSubscriptionExpiryWarning();
  useAliasMicrophoneMigration();

  // Loaded here rather than per page. Routes reached directly - a reload on `/configuration`, the
  // onboarding gate on `/` - all read the config, and every one of them holding its own fetch is
  // how one of them ends up not having it. Pages that need a *fresh* read still ask for one.
  const loadConfig = useConfigStore((s) => s.loadConfig);
  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  // Watched from the app shell rather than from `/`, because this has to see *every* sign-out.
  // The index route observes only the ones that happen while it is mounted, so signing out from
  // Configuration - or having a token expire anywhere - left the dismissal standing, and the next
  // account to sign in was never offered setup at all.
  const { appState } = useAppState();
  const isLoggedIn = appState?.isLoggedIn;
  const resetOnboardingDismissed = useOnboardingDismissed((s) => s.reset);
  useEffect(() => {
    if (isLoggedIn === false) resetOnboardingDismissed();
  }, [isLoggedIn, resetOnboardingDismissed]);

  // And so is the redirect, for exactly the same reason. It used to live on `/` alone - the one
  // route that cannot be signed out of without being on it - while sign-out is reachable from
  // every route, through the titlebar menu and the command palette, both mounted here. Signing
  // out from Configuration, Payment, Account, Documentation or an interview therefore left the
  // user sitting on a page they were no longer authenticated for, with no way to a sign-in
  // screen but the menu they had just used. A token expiring does the same thing to the same
  // flag, from main, on whatever route the user happens to be on.
  //
  // The whole of `/auth` is excluded rather than just `/auth/login`: a signed-out user is
  // already where they belong on all three of those routes, and redirecting would throw someone
  // out of the signup or forgot-password flow they had just opened.
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const onAuthRoute = pathname === '/auth' || pathname.startsWith('/auth/');
  useEffect(() => {
    if (isLoggedIn === false && !onAuthRoute) navigate('/auth/login', { replace: true });
  }, [isLoggedIn, onAuthRoute, navigate]);

  // Nothing else does: `/main` and its Stop are gone with the redirect, and the microphone and the
  // call would go on being captured behind the sign-in screen.
  const running = appState?.runningState === RunningState.Running;
  const stopAssistant = useAssistantService((s) => s.stopAssistant);
  useEffect(() => {
    if (isLoggedIn !== false || !running) return;
    stopAssistant().catch((e) => console.error('Failed to stop the assistant on sign-out:', e));
  }, [isLoggedIn, running, stopAssistant]);

  const railVisible = useAppRailVisible();

  // Dialogs are portalled into the area under the titlebar, not over it, so the window can still be
  // moved, minimized and closed with one open. In stealth there is no titlebar and it is the window.
  const [container, setContainer] = React.useState<HTMLElement | null>(null);
  const bodyRef = React.useCallback((el: HTMLElement | null) => {
    setContainer(el);
  }, []);

  useEffect(() => {
    const api = window.electronAPI;
    if (!api?.onPushNotification) return;

    const remove = api.onPushNotification((notification: PushNotification) => {
      try {
        const msg = notification.message;
        const type = notification.type;

        // Keyed by the message, so the same notice raised twice - both ASR channels reporting the
        // same failure, a hotkey pressed repeatedly - replaces the toast on screen rather than
        // stacking copies of it.
        const options = { id: `push:${type}:${msg}` };
        if (type === 'error') toast.error(msg, options);
        else if (type === 'info') toast.info(msg, options);
        else if (type === 'success') toast.success(msg, options);
        else if (type === 'warning') toast.warning(msg, options);
        else toast(msg, options);
      } catch (e) {
        console.warn('push notification handler error', e);
      }
    });

    return () => remove?.();
  }, []);

  return (
    <MainContainerContext.Provider value={container}>
      <main className="relative overflow-hidden bg-background">
        <div className="flex flex-col h-dvh">
          <Titlebar />
          <div ref={bodyRef} className="relative flex flex-1 min-h-0">
            {railVisible && <AppRail />}
            {/* Keyed on the route so each rail destination plays the enter transition once. Never
                on whether the rail is showing: that flips on the same route - Home as sign-in
                resolves at launch - and a key change there would remount the page and drop its
                state. Routes off the rail share one key, so moving between the auth steps does
                not remount their shared layout either. */}
            <div
              key={RAIL_ROUTES.includes(pathname) ? pathname : 'off-rail'}
              className={`flex-1 min-w-0 flex flex-col overflow-auto hide-scrollbar${railVisible ? ' view-enter' : ''}`}
            >
              {children}
            </div>
          </div>
        </div>
        <UpdateNotification />
      </main>

      {/* Mounted here rather than on the interview page: it also answers a close prompt from
          main, which can arrive while the user is on the login or payment route. */}
      <SaveHistoryDialog />
      {/* Mounted once at the app shell so Cmd/Ctrl+K and the titlebar button work from any
          route, not just /main. */}
      <CommandPalette />
      <HotkeyCheatsheetDialog open={hotkeyHelpOpen} onOpenChange={setHotkeyHelpOpen} />
    </MainContainerContext.Provider>
  );
}
