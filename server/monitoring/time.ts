export function nextMinute(time: number): number {
  return (Math.floor(time / 60_000) + 1) * 60_000
}
