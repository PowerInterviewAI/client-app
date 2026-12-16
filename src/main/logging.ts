/**
 * The app's log file, `main.log` in the platform's log folder: main's console, uncaught errors in
 * main, and crashes and hangs. Imported first in `index.ts`, so every module after it logs into the
 * file from its first line. The renderer's console is not forwarded: see CLAUDE.md, **Log file**.
 */
import { app, shell } from 'electron';
import log from 'electron-log/main';
import fs from 'fs';
import os from 'os';
import path from 'path';

import { redactValue } from './utils/log-redact.js';

/** A new file at this size; the previous ones are kept as main.1.log to main.N.log. */
export const LOG_MAX_BYTES = 5 * 1024 * 1024;
export const LOG_ARCHIVES = 4;

const PRODUCT_NAME = 'Power Interview AI';

/**
 * Pinned rather than left to `app.getPath('logs')`, which follows the app's name: that is only set
 * in `index.ts` after every import has run, so in dev the first lines and the rest would land in
 * two folders. These are the platform's usual places, and what a packaged build gets anyway.
 */
export function logDirectory(): string {
  return process.platform === 'darwin'
    ? path.join(os.homedir(), 'Library', 'Logs', PRODUCT_NAME)
    : path.join(app.getPath('appData'), PRODUCT_NAME, 'logs');
}

/** main.log becomes main.1.log, main.1.log becomes main.2.log, and the oldest goes. */
function archive(file: { path: string }): void {
  const { dir, name, ext } = path.parse(file.path);
  const numbered = (n: number) => path.join(dir, `${name}.${n}${ext}`);
  try {
    fs.rmSync(numbered(LOG_ARCHIVES), { force: true });
    for (let n = LOG_ARCHIVES - 1; n >= 1; n--) {
      if (fs.existsSync(numbered(n))) fs.renameSync(numbered(n), numbered(n + 1));
    }
    fs.renameSync(file.path, numbered(1));
  } catch (error) {
    // The transport carries on in the same file, which is better than losing the lines.
    process.stderr.write(`Could not rotate the log: ${String(error)}\n`);
  }
}

function header(): string {
  return [
    `Power Interview AI ${app.getVersion()}${app.isPackaged ? '' : ' (dev)'}`,
    `Electron ${process.versions.electron}, Chromium ${process.versions.chrome}, Node ${process.versions.node}`,
    `${os.type()} ${os.release()} ${process.arch}, ${Math.round(os.totalmem() / 2 ** 30)} GB`,
  ].join(' | ');
}

let started = false;

export function startLogging(): void {
  if (started) return;
  started = true;

  app.setAppLogsPath(logDirectory());
  const file = log.transports.file;
  file.resolvePathFn = (variables) => path.join(logDirectory(), variables.fileName ?? 'main.log');
  file.fileName = 'main.log';
  file.maxSize = LOG_MAX_BYTES;
  // Queued and written in batches: a synchronous write per line blocked main on the disk, and main
  // carries the IPC an interview runs on. The cost is the last lines before a hard crash.
  file.sync = false;
  file.archiveLogFn = archive;
  file.level = app.isPackaged ? 'info' : 'debug';
  file.format = '[{y}-{m}-{d} {h}:{i}:{s}.{ms}{z}] [{level}] [{processType}] {text}';
  log.transports.console.level = app.isPackaged ? 'warn' : 'debug';

  log.hooks.push((message) => ({
    ...message,
    data: message.data.map((item) => redactValue(item)),
  }));

  // Every module's console goes to the file from here on.
  Object.assign(console, log.functions);

  log.errorHandler.startCatching({ showDialog: false });
  log.eventLogger.startLogging();

  log.info(`---- ${header()}`);
}

startLogging();

export function openLogFolder(): Promise<string> {
  return shell.openPath(logDirectory());
}
