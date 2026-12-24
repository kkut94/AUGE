export function greetingFor(time: Date): string {
  const h = time.getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/** Local time of the next midnight reset, e.g. "12:00 AM". */
export function nextResetLabel(now: number): string {
  const d = new Date(now);
  d.setHours(24, 0, 0, 0);
  return `tonight at ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
}
