import { ipcMain, session } from 'electron';
import loopbackPkg from 'electron-audio-loopback';

import { BACKEND_BASE_URL } from '../consts.js';
import { mockInterviewService } from '../services/mock-interview.service.js';
import { transcriptService } from '../services/transcript.service.js';
import { configStore } from '../store/config.store.js';

let loopbackInitialized = false;
const { initMain: initAudioLoopback } = loopbackPkg;

export function initializeAudioLoopback(): void {
  if (loopbackInitialized) return;
  initAudioLoopback();
  loopbackInitialized = true;
}

export function registerTranscriptHandlers(): void {
  ipcMain.handle('transcription:clear', async () => {
    transcriptService.clear();
  });
  ipcMain.handle('transcription:start', async () => {
    await transcriptService.start();
  });
  ipcMain.handle('transcription:stop', async () => {
    await transcriptService.stop();
  });
  ipcMain.handle('transcription:ingest', async (_event, payload) => {
    await transcriptService.ingest(payload?.channel, payload?.type, payload?.text);
  });
  ipcMain.handle('transcription:channel-disconnected', async (_event, channel: string) => {
    // A mock interview reports its own microphone, over `mock-interview:set-hearing`.
    if (!mockInterviewService.isActive()) transcriptService.handleChannelDisconnected(channel);
  });
  ipcMain.handle('transcription:set-session-token', async (_event, sessionToken: string) => {
    // Read by the renderer some steps ago: a sign-out since then has removed this cookie, and
    // writing it back would keep the ended session's token in the cookie jar.
    if (!sessionToken || sessionToken !== configStore.getConfig().sessionToken) return;
    const url = BACKEND_BASE_URL.replace(/^ws/i, 'http');
    const isSecure = url.startsWith('https://');
    await session.defaultSession.cookies.set({
      url,
      name: 'session_token',
      value: sessionToken,
      secure: isSecure,
      httpOnly: false,
      sameSite: isSecure ? 'no_restriction' : 'lax',
      path: '/',
    });
  });
}
