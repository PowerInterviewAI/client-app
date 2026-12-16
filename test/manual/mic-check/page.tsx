/** The app's own microphone check on an otherwise empty page, for `run.mjs`. */
import './page.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import MicCheckDialog from '../../../src/renderer/components/custom/mic-check-dialog';
import { useConfigStore } from '../../../src/renderer/hooks/use-config-store';

const kind = new URLSearchParams(location.search).get('kind') === 'mock' ? 'mock' : 'live';
const opened = Date.now();
const mark = (name: string) => {
  document.body.dataset[name] = String(Date.now() - opened);
};

void useConfigStore
  .getState()
  .loadConfig()
  .then(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <MicCheckDialog
          open
          kind={kind}
          onPassed={() => mark('passed')}
          onCancel={() => mark('cancelled')}
        />
      </StrictMode>
    );
  });
