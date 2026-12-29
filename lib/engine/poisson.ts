export const MAX_GOALS = 10

export function poissonPmf(lambda: number, maxGoals = MAX_GOALS): number[] {
  const probs: number[] = []
  if (!(lambda > 0)) {
    return Array.from({ length: maxGoals + 1 }, (_, k) => (k === 0 ? 1 : 0))
  }
  let p = Math.exp(-lambda)
  probs.push(p)
  for (let k = 1; k <= maxGoals; k++) {
    p = (p * lambda) / k
    probs.push(p)
  }
  return probs
}
