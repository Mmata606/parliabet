export const SAST_TIME_ZONE = 'Africa/Johannesburg'

const dateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: SAST_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: SAST_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

const longDateFormatter = new Intl.DateTimeFormat('en-ZA', {
  timeZone: SAST_TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

/** Calendar day (YYYY-MM-DD) in Africa/Johannesburg for a kickoff timestamp. */
export function sastDateKey(value: string | Date): string {
  return dateKeyFormatter.format(typeof value === 'string' ? new Date(value) : value)
}

/** Kickoff clock time (HH:mm) in Africa/Johannesburg. */
export function sastTime(value: string | Date): string {
  return timeFormatter.format(typeof value === 'string' ? new Date(value) : value)
}

export function sastLongDate(value: string | Date): string {
  return longDateFormatter.format(typeof value === 'string' ? new Date(value) : value)
}

/** Default kickoff for a date-only CSV row: 15:00 SAST (UTC+2, no DST). */
export function defaultKickoffForDate(dateKey: string): Date {
  return kickoffAtSast(dateKey, 15)
}

export function kickoffAtSast(dateKey: string, hour: number, minute = 0): Date {
  const h = String(hour).padStart(2, '0')
  const m = String(minute).padStart(2, '0')
  return new Date(`${dateKey}T${h}:${m}:00.000+02:00`)
}
