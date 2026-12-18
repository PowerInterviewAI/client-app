/**
 * An interview starts without a full name or a profile.
 *
 * Both used to be required, and a new account was sent to a form before it had seen the app do
 * anything. The name falls back to the signup username; a missing profile is sent as a note that
 * keeps answers general, because an empty `[CANDIDATE PROFILE]` invites the model to make up a
 * background the candidate would read aloud as their own. Neither fallback is stored.
 */
import { createChecker, loadMain, readSource } from './helpers.mjs';

const src = (path) => readSource(new URL(`../src/${path}`, import.meta.url));

export async function run() {
  const { check, failures } = createChecker('optional-profile');
  const { candidateName, nameFromUsername } = await loadMain('utils/candidate-name.js');
  const { profileForRequest, NO_PROFILE_NOTE } = await loadMain('utils/profile-for-request.js');

  check('a set name wins', candidateName('  Jane Doe ', 'jdoe') === 'Jane Doe');
  check('an empty name goes by the username', candidateName('  ', 'anna') === 'Anna');
  check(
    'each word of the username is capitalised, the rest kept',
    nameFromUsername(' anna  mcDonald ') === 'Anna McDonald'
  );
  check('no name and no username is empty', candidateName('', '') === '');

  check('a profile is sent as it is', profileForRequest('Ten years of Go') === 'Ten years of Go');
  check(
    'no profile is sent as the note, whitespace included',
    profileForRequest('') === NO_PROFILE_NOTE && profileForRequest(' \n ') === NO_PROFILE_NOTE
  );
  check(
    'the note forbids invented specifics',
    /Do not state specific employers/.test(NO_PROFILE_NOTE) &&
      /\[your company\]/.test(NO_PROFILE_NOTE)
  );

  // Every request that carries a profile goes through the note: one that did not would send the
  // empty block this exists to avoid.
  const sites = [
    'main/services/suggestion-live.service.ts',
    'main/services/suggestion-action.service.ts',
    'main/services/mock-interview.service.ts',
  ];
  check(
    'every request sends the profile through profileForRequest',
    sites.every(
      (site) =>
        !/profile_data: interviewConfig\.profileData,/.test(src(site)) &&
        /profile_data: profileForRequest\(interviewConfig\.profileData\),/.test(src(site))
    )
  );
  check(
    'the export goes by the fallback name',
    /candidateName\(state\.interviewConfig\.fullName, state\.accountUsername\)/.test(
      src('main/services/tools.service.ts')
    )
  );

  const startPaths = [
    'renderer/components/custom/live-start-flow.tsx',
    'renderer/hooks/use-mock-interview-setup-form.ts',
  ];
  check(
    'neither start path refuses a missing name or profile',
    startPaths.every(
      (path) =>
        !src(path).includes('checks.nameMissing') && !src(path).includes('checks.profileMissing')
    )
  );
  check(
    'the account page saves without a name or profile',
    src('renderer/pages/account/index.tsx').includes(
      'disabled={form.saving || form.loading || !form.loaded}'
    )
  );
  check(
    'the wizard holds its profile step only while the account cannot be read',
    src('renderer/pages/onboarding/index.tsx').includes(
      "const profileBlocked = step === 'profile' && !form.loaded;"
    )
  );
  check(
    'the reminder before a start says when there is no profile',
    src('renderer/components/custom/context-reminder-dialog.tsx').includes(
      't.contextReminder.noProfile'
    )
  );
  check(
    'sign-out clears the username with the rest of the account',
    /accountEmail: '',\s*accountUsername: '',/.test(src('main/services/account.service.ts'))
  );

  return failures;
}
