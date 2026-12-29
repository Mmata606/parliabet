export function formatPercent(value: number, digits = 0): string {
  return `${(value * 100).toFixed(digits)}%`
}

export function formatOddsPrice(value: number): string {
  return value.toFixed(2)
}

export function formatPpg(value: number | null): string {
  return value === null ? '—' : value.toFixed(2)
}

export function formatDays(value: number | null): string {
  if (value === null) return '—'
  if (value === 0) return 'Same day'
  return `${value}d`
}

export function formatDecimal(value: number, digits = 2): string {
  return value.toFixed(digits)
}
