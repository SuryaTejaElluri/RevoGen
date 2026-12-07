// Integrity (proctoring) event labels and severity, shared by MCQ and coding results.
export const EVENT_META: Record<string, { label: string; severity: 'bad' | 'warn' | 'info'; pro?: boolean }> = {
  TAB_SWITCH: { label: 'Switched tab', severity: 'warn' },
  WINDOW_BLUR: { label: 'Left the test window', severity: 'warn' },
  RIGHT_CLICK: { label: 'Right-click blocked', severity: 'info' },
  FULLSCREEN_EXIT: { label: 'Exited fullscreen', severity: 'bad' },
  COPY_ATTEMPT: { label: 'Tried to copy', severity: 'bad' },
  PASTE_ATTEMPT: { label: 'Tried to paste', severity: 'bad' },
  DEVTOOLS_SHORTCUT: { label: 'Tried to open DevTools', severity: 'bad' },
  KEYBOARD_SHORTCUT_BLOCKED: { label: 'Blocked shortcut', severity: 'info' },
  FACE_MISSING: { label: 'No face in camera', severity: 'warn', pro: true },
  MULTIPLE_FACES: { label: 'More than one face', severity: 'bad', pro: true },
  NOISE_WARNING: { label: 'Loud noise', severity: 'warn', pro: true },
  CAMERA_DISABLED: { label: 'Camera turned off', severity: 'bad', pro: true },
  MIC_DISABLED: { label: 'Microphone turned off', severity: 'bad', pro: true },
  GAZE_AWAY: { label: 'Looked away', severity: 'warn', pro: true },
  PHONE_DETECTED: { label: 'Phone detected', severity: 'bad', pro: true },
  FACE_NOT_CENTERED: { label: 'Face not centred', severity: 'info', pro: true },
  SCREEN_SHARE_STOPPED: { label: 'Stopped screen share', severity: 'bad', pro: true },
};

export const eventLabel = (type: string) => EVENT_META[type]?.label ?? type.replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());
export const eventSeverity = (type: string) => EVENT_META[type]?.severity ?? 'warn';

/** Risk chip class + label for a suspicion level (CLEAN/LOW/MEDIUM/HIGH/CRITICAL). */
export const riskChip = (level?: string | null) => {
  const l = (level ?? 'LOW').toUpperCase();
  if (l === 'CLEAN' || l === 'LOW') return { cls: 'risk-LOW', label: l === 'CLEAN' ? 'Clean' : 'Low risk' };
  if (l === 'MEDIUM') return { cls: 'risk-MEDIUM', label: 'Medium risk' };
  return { cls: 'risk-HIGH', label: l === 'CRITICAL' ? 'Critical risk' : 'High risk' };
};

/** CSV with proper quoting (commas, quotes and newlines inside fields). */
export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => {
    const s = v == null ? '' : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
