// Lightweight duplicate detection for idea titles: normalised text + word overlap.
const STOP = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'how', 'why', 'what', 'my', 'i', 'is', 'it', 'we', 'you', 'your',
])

const words = (s) =>
  (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))

export function similarity(a, b) {
  const A = new Set(words(a))
  const B = new Set(words(b))
  if (!A.size || !B.size) return 0
  let hit = 0
  A.forEach((w) => B.has(w) && hit++)
  return hit / Math.min(A.size, B.size)
}

export function findDuplicates(title, items, ignoreId) {
  const t = (title || '').trim()
  if (t.length < 4) return []
  return items
    .filter((i) => i.id !== ignoreId)
    .map((i) => ({ item: i, score: similarity(t, i.title) }))
    .filter((x) => x.score >= 0.75)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.item)
}
