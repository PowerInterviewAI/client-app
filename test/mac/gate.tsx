/** The app's own permission gate on an otherwise empty page, for `permission-gate.mjs`. */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import PermissionGateDialog from '../../src/renderer/components/custom/permission-gate-dialog';
import { useConfigStore } from '../../src/renderer/hooks/use-config-store';
import { canHearSystemAudio } from '../../src/renderer/lib/system-audio';

const started = () => document.body.setAttribute('data-started', 'true');

Object.assign(window, { canHearSystemAudio });

void useConfigStore
  .getState()
  .loadConfig()
  .then(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <PermissionGateDialog open onOpenChange={() => {}} onProceed={started} />
      </StrictMode>
    );
  });
