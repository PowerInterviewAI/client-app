import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { AccountForm } from '@/hooks/use-account-form';
import { useAppState } from '@/hooks/use-app-state';
import { useT } from '@/i18n';

import { nameFromUsername } from '../../../../main/utils/candidate-name';

// Kept in sync with the backend's MAX_PROFILE_DATA_LENGTH / MAX_CONTEXT_LENGTH (app/cfg/llm.py)
const MAX_FIELD_LENGTH = 128_000;
// Kept in sync with the backend's MAX_USERNAME_LENGTH (app/cfg/llm.py)
const MAX_NAME_LENGTH = 1_000;

/**
 * How much of a long field's budget is left, once it is close enough to matter.
 *
 * `maxLength` on a textarea truncates a paste silently, which for these two fields means a CV or
 * a job description arriving 2,000 characters shorter than the one the user copied, with nothing
 * on screen having said so. Hidden below the threshold: a counter over an empty box is noise,
 * and the limit is generous enough that most sessions never approach it.
 */
const LIMIT_NOTICE_RATIO = 0.9;

function FieldLimitNotice({ value, max }: { value: string; max: number }) {
  const t = useT();
  if (value.length < max * LIMIT_NOTICE_RATIO) return null;

  const atLimit = value.length >= max;
  return (
    <p
      className={`text-[11px] tabular-nums ${atLimit ? 'text-destructive' : 'text-muted-foreground'}`}
      // Announced when it changes rather than only on focus: the moment it matters is a paste
      // that was cut short, which is not a keystroke the user is watching the counter for.
      role="status"
    >
      {atLimit
        ? t.profileFields.limitReached(max)
        : t.profileFields.charactersLeft(max - value.length)}
    </p>
  );
}

/** What belongs in a field, beside its name rather than in it, so the short name still reads alone. */
function FieldKinds({ text }: { text: string }) {
  return <span className="font-normal text-muted-foreground"> ({text})</span>;
}

/**
 * The three account fields, one component each.
 *
 * Split rather than shipped as one block because the first-run wizard asks for the name and CV on
 * one step and the job context on the next, while the account page shows all three together. Each
 * takes the shared `AccountForm` so neither surface holds its own copy of the state.
 */
/**
 * Every field is disabled while the account is still loading. Not cosmetic: the fetch runs to
 * 30 seconds, the fields render immediately, and typing into an empty-looking form before it
 * lands is exactly the case where the response would overwrite what was typed.
 */
export function FullNameField({ form }: { form: AccountForm }) {
  const t = useT();
  const { appState } = useAppState();
  const fallbackName = nameFromUsername(appState?.accountUsername ?? '');

  return (
    <div className="space-y-2">
      <Label htmlFor="account-full-name">{t.profileFields.fullName}</Label>
      <Input
        id="account-full-name"
        value={form.fullName}
        onChange={(e) => form.setFullName(e.target.value)}
        // Optional: an empty name goes by the username (`candidateName`), and this says which.
        placeholder={
          fallbackName
            ? t.profileFields.fullNameFallback(fallbackName)
            : t.profileFields.fullNamePlaceholder
        }
        maxLength={MAX_NAME_LENGTH}
        disabled={form.loading}
      />
    </div>
  );
}

export function ProfileField({ form }: { form: AccountForm }) {
  const t = useT();

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor="account-profile">
          {t.profileFields.profile}
          <FieldKinds text={t.profileFields.profileKinds} />
        </Label>
        <FieldLimitNotice value={form.profileData} max={MAX_FIELD_LENGTH} />
      </div>
      <Textarea
        id="account-profile"
        value={form.profileData}
        onChange={(e) => form.setProfileData(e.target.value)}
        disabled={form.loading}
        placeholder={t.profileFields.profilePlaceholder}
        className="min-h-16 max-h-40 overflow-auto text-sm"
        maxLength={MAX_FIELD_LENGTH}
      />
    </div>
  );
}

export function ContextField({ form }: { form: AccountForm }) {
  const t = useT();

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor="account-context">
          {t.profileFields.context}
          <FieldKinds text={t.profileFields.contextKinds} />
        </Label>
        <FieldLimitNotice value={form.context} max={MAX_FIELD_LENGTH} />
      </div>
      <Textarea
        id="account-context"
        value={form.context}
        onChange={(e) => form.setContext(e.target.value)}
        disabled={form.loading}
        placeholder={t.profileFields.contextPlaceholder}
        className="min-h-16 max-h-40 overflow-auto text-sm"
        maxLength={MAX_FIELD_LENGTH}
      />
    </div>
  );
}
