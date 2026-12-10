import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { AccountForm } from '@/hooks/use-account-form';
import { useT } from '@/i18n';

// Kept in sync with the backend's MAX_PROFILE_DATA_LENGTH / MAX_CONTEXT_LENGTH (app/cfg/llm.py).
// Both ride on every live turn and mock question, so these bound what each request costs. A real
// CV is 3-15k characters; the context also holds notes and summaries of earlier rounds.
const MAX_PROFILE_LENGTH = 24_000;
const MAX_CONTEXT_LENGTH = 48_000;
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

/**
 * The `maxLength` for a field holding `value`: the limit, or the text's own length when it was
 * saved before the limit came down. Such text is kept (the backend stores it as is and an
 * interview uses its start and end); it can be shortened but not added to, which is the same rule
 * the backend applies on save (`fit_saved_field`). Cutting it here would shorten the user's text
 * the moment the page loaded.
 */
function allowedLength(value: string, max: number) {
  return Math.max(max, value.length);
}

function FieldLimitNotice({ value, max }: { value: string; max: number }) {
  const t = useT();
  if (value.length < max * LIMIT_NOTICE_RATIO) return null;

  if (value.length > max) {
    return (
      <p className="text-[11px] text-muted-foreground" role="status">
        {t.profileFields.savedOverLimit(max)}
      </p>
    );
  }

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

function RequiredMark() {
  return (
    <span className="text-destructive" aria-hidden="true">
      {' '}
      *
    </span>
  );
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

  return (
    <div className="space-y-2">
      <Label htmlFor="account-full-name">
        {t.profileFields.fullName}
        <RequiredMark />
      </Label>
      <Input
        id="account-full-name"
        required
        value={form.fullName}
        onChange={(e) => form.setFullName(e.target.value)}
        placeholder={t.profileFields.fullNamePlaceholder}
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
          <RequiredMark />
        </Label>
        <FieldLimitNotice value={form.profileData} max={MAX_PROFILE_LENGTH} />
      </div>
      <Textarea
        id="account-profile"
        required
        value={form.profileData}
        onChange={(e) => form.setProfileData(e.target.value)}
        disabled={form.loading}
        placeholder={t.profileFields.profilePlaceholder}
        className="min-h-16 max-h-40 overflow-auto text-sm"
        maxLength={allowedLength(form.profileData, MAX_PROFILE_LENGTH)}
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
        <FieldLimitNotice value={form.context} max={MAX_CONTEXT_LENGTH} />
      </div>
      <Textarea
        id="account-context"
        value={form.context}
        onChange={(e) => form.setContext(e.target.value)}
        disabled={form.loading}
        placeholder={t.profileFields.contextPlaceholder}
        className="min-h-16 max-h-40 overflow-auto text-sm"
        maxLength={allowedLength(form.context, MAX_CONTEXT_LENGTH)}
      />
      {/* Once the context is filling up, say what keeps it useful: a raw transcript of one earlier
          round is ~38k characters, a summary of it a tenth of that, and the model reads both. */}
      {form.context.length >= MAX_CONTEXT_LENGTH * LIMIT_NOTICE_RATIO && (
        <p className="text-[11px] text-muted-foreground">{t.profileFields.contextSummaryHint}</p>
      )}
    </div>
  );
}
