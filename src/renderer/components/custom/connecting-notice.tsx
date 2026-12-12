import { Loader } from 'lucide-react';

import { useT } from '@/i18n';

export default function ConnectingNotice() {
  const t = useT();

  return (
    <div className="fixed top-11 left-1/2 -translate-x-1/2 bg-background text-foreground text-xs font-medium px-4 py-1 rounded-full shadow-xl z-50 border border-destructive flex items-center gap-2">
      <Loader className="size-3 animate-spin text-destructive" />
      <span>{t.notices.connecting}</span>
    </div>
  );
}
