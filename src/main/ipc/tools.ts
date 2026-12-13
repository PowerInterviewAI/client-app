import { ipcMain } from 'electron';

import { toolsService } from '../services/tools.service.js';
import { ExportFormat } from '../types/export.js';

export function registerToolsHandlers(): void {
  ipcMain.handle('tools:export-transcript', async (_event, format: ExportFormat = 'docx') => {
    return toolsService.exportTranscript(format);
  });
  ipcMain.handle('tools:export-mock-report', async (_event, format: ExportFormat = 'docx') => {
    return toolsService.exportMockReport(format);
  });
  ipcMain.handle('tools:clear-all', async () => {
    await toolsService.clearAll();
  });
  ipcMain.handle('tools:set-placeholder-data', async () => {
    await toolsService.setPlaceholderData();
  });
}
