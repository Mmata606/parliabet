import {
  clamp,
  decodeEntities,
  formatRelativeTime,
  slugSafe,
  stripTags,
} from './format'
import type { InsiderItem, TeamNewsItem } from './types'

const RSS_ROOT = 'https://news.google.com/rss/search?q='
const RSS_SUFFIX = '&hl=en-US&gl=US&ceid=US:en'
const REVALIDATE_SECONDS = 300
const WIRE_LIMIT = 14

type RawNewsItem = {
  title: string
  source: string
  url: string
  publishedAt: string
}

const FALLBACK_INSIDER_ITEMS: InsiderItem[] = [
  {
    id: 'fallback-romano-arsenal',
    title:
      'Fabrizio Romano News: Arsenal want Nusa ahead of Vinicius as Man Utd get Simakan stance',
    source: 'FootballTransfers.com',
    url: 'https://news.google.com/search?q=Fabrizio+Romano+Arsenal+Nusa&hl=en-US&gl=US&ceid=US:en',
    publishedAt: '2026-12-28T09:05:00Z',
    timeLabel: 'Recent',
    tag: 'Market',
  },
  {
    id: 'fallback-donnarumma',
    title: 'Report: Donnarumma seriously considering Serie A return amid Inter links',
    source: 'Yahoo Sports',
    url: 'https://news.google.com/search?q=Donnarumma+Inter+Serie+A&hl=en-US&gl=US&ceid=US:en',
    publishedAt: '2026-12-27T11:49:00Z',
    timeLabel: 'Yesterday',
    tag: 'Market',
  },
  {
    id: 'fallback-dealsheet',
    title:
      'The Transfer DealSheet: Latest on January window plans for Man Utd, Arsenal, Liverpool, Real Madrid and more',
    source: 'The Athletic via The New York Times',
    url: 'https://news.google.com/search?q=Transfer+DealSheet+Arsenal+Liverpool+Real+Madrid&hl=en-US&gl=US&ceid=US:en',
    publishedAt: '2026-12-27T15:11:00Z',
    timeLabel: 'Yesterday',
    tag: 'Market',
  },
]

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function classifyHeadline(title: string): string {
  const lower = title.toLowerCase()
  if (
    /(injur|team news|line-?up|suspens|fitness|return|ruled out|doubt|scan|surgery)/.test(
      lower,
    )
  ) {
    return 'Squad watch'
  }
  if (/(transfer|sign|loan|bid|deal|move|contract|target|fee|window|romano|ornstein)/.test(lower)) {
    return 'Market'
  }
  if (/(predicted|preview|odds|tips|how to watch)/.test(lower)) {
    return 'Matchday'
  }
  return 'Talking point'
}

function normalizeSource(raw: string): string {
  const trimmed = raw.trim()
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      return new URL(trimmed).hostname.replace(/^www\./, '')
    } catch {
      return 'Web'
    }
  }
  return trimmed || 'Google News'
}

function extractTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'))
  return match ? match[1] : ''
}

function parseRss(xml: string): RawNewsItem[] {
  const blocks = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? []
  return blocks
    .map((block) => {
      const rawTitle = extractTag(block, 'title')
      const rawSource = extractTag(block, 'source')
      const rawLink = extractTag(block, 'link')
      const rawDate = extractTag(block, 'pubDate')
      const source = normalizeSource(decodeEntities(stripTags(rawSource)))
      let title = decodeEntities(stripTags(rawTitle)).trim()
      if (source) {
        title = title.replace(new RegExp(`\\s+-\\s+${escapeRegExp(source)}$`, 'i'), '').trim()
      }
      const url = decodeEntities(rawLink).trim()
      const published = new Date(rawDate)
      const publishedAt = Number.isNaN(published.getTime())
        ? new Date().toISOString()
        : published.toISOString()
      return { title, source, url, publishedAt }
    })
    .filter((item) => item.title.length > 12 && /^https?:\/\//.test(item.url))
}

async function fetchNewsQuery(query: string): Promise<RawNewsItem[]> {
  const url = `${RSS_ROOT}${encodeURIComponent(query)}${RSS_SUFFIX}`
  const response = await fetch(url, {
    headers: {
      Accept: 'application/rss+xml, application/xml, text/xml',
      'User-Agent': 'Mozilla/5.0 (compatible; Parliabet/1.0; news reader)',
    },
    next: { revalidate: REVALIDATE_SECONDS },
  })
  if (!response.ok) {
    throw new Error(`News request failed (${response.status}) for ${query}`)
  }
  return parseRss(await response.text())
}

function normalizeKey(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function toInsiderItem(
  item: RawNewsItem,
  nowMs: number,
  score: number,
  coverage: number,
): InsiderItem {
  return {
    id: slugSafe(`${item.source}-${item.title}`).slice(0, 72),
    title: item.title,
    source: item.source,
    url: item.url,
    publishedAt: item.publishedAt,
    timeLabel: formatRelativeTime(item.publishedAt, nowMs),
    tag: classifyHeadline(item.title),
    score: Math.round(score),
    coverage,
  }
}

function uniqueNews(groups: RawNewsItem[][]): RawNewsItem[] {
  const seen = new Set<string>()
  const merged: RawNewsItem[] = []
  for (const item of groups.flat()) {
    const key = normalizeKey(item.title)
    if (!key || seen.has(key)) continue
    seen.add(key)
    merged.push(item)
  }
  return merged.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  )
}

// ---------- Interest ranking ----------
// The wire should lead with the stories the desk would actually open first,
// not simply the newest headline. Each story is scored on recency, outlet
// weight, topic weight and how many newsrooms are chasing it; near-duplicate
// headlines are merged into one slot with a coverage count.

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'after', 'over',
  'amid', 'ahead', 'about', 'have', 'has', 'will', 'are', 'was', 'were', 'his',
  'her', 'their', 'its', 'but', 'not', 'out', 'off', 'new', 'now', 'who',
  'what', 'when', 'why', 'how', 'can', 'could', 'may', 'might', 'more', 'most',
  'than', 'then', 'them', 'they', 'you', 'your', 'our', 'all', 'any', 'been',
  'being', 'both', 'did', 'does', 'done', 'just', 'like', 'make', 'many',
  'much', 'one', 'two', 'via', 'vs', 'report', 'reports', 'news', 'latest',
  'today', 'live', 'update', 'updates', 'says', 'said', 'claim', 'claims',
  'football', 'soccer', 'club', 'clubs', 'player', 'players', 'team', 'teams',
  'transfer', 'transfers', 'deal', 'deals', 'window', 'january', 'summer',
  'sign', 'signs', 'signing', 'move', 'moves', 'set', 'get', 'gets', 'could',
])

function titleTokens(title: string): Set<string> {
  const tokens = title
    .toLowerCase()
    .replace(/[’']/g, '')
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token))
  return new Set(tokens)
}

function sharedCount(a: Set<string>, b: Set<string>): number {
  let shared = 0
  const [small, large] = a.size <= b.size ? [a, b] : [b, a]
  for (const token of small) {
    if (large.has(token)) shared += 1
  }
  return shared
}

function clusterNews(items: RawNewsItem[]): { items: RawNewsItem[]; tokens: Set<string> }[] {
  const clusters: { items: RawNewsItem[]; tokens: Set<string> }[] = []
  for (const item of items) {
    const tokens = titleTokens(item.title)
    let placed = false
    for (const cluster of clusters) {
      const smaller = Math.min(tokens.size, cluster.tokens.size)
      if (smaller < 2) continue
      const shared = sharedCount(tokens, cluster.tokens)
      const sameStory =
        smaller <= 3
          ? shared >= 2 && shared / smaller >= 0.66
          : shared >= 3 && shared / smaller >= 0.52
      if (sameStory) {
        cluster.items.push(item)
        placed = true
        break
      }
    }
    if (!placed) clusters.push({ items: [item], tokens })
  }
  return clusters
}

const TOPIC_RULES: { pattern: RegExp; weight: number }[] = [
  {
    pattern:
      /world record|record fee|record deal|record signing|£\d+(\.\d+)?m|€\d+(\.\d+)?m|\$\d+(\.\d+)?m/,
    weight: 11,
  },
  {
    pattern:
      /here we go|medical|agrees? (a )?(deal|terms)|agreed (a )?(deal|fee)|signs? (for|until)|unveil|completed move|undergo/,
    weight: 8,
  },
  {
    pattern: /transfer (request|list)|hands? in a? ?transfer|release clause|bid|tapping up|swap deal|loan/,
    weight: 5,
  },
  {
    pattern:
      /ruled out|out for (the season|\w+ (weeks|months))|injur|surgery|hamstring|acl|fracture|suspens|banned|sent off/,
    weight: 8,
  },
  {
    pattern: /sack|sacked|axed|part ways|appoint|new (head )?coach|new manager|resign|interim/,
    weight: 8,
  },
  {
    pattern: /hat-trick|stunner|thriller|comeback|late winner|injury-time|derby|upset|shock/,
    weight: 7,
  },
  {
    pattern: /title race|title charge|relegation (battle|six-pointer)|top four|race for|champions league (spot|place)/,
    weight: 5,
  },
  { pattern: /var|controvers|appeal|charge|investigation|probe|apolog/, weight: 5 },
  { pattern: /1,?000|milestone|eclipse|all-time record|history maker/, weight: 6 },
  {
    pattern:
      /preview|predict|tips?|odds|betting|accumulator|how to watch|live stream|tv (channel|info)|fpl|fantasy|team of the week|quiz|vote|ranked|power rankings/,
    weight: -10,
  },
]

const SOURCE_RULES: { pattern: RegExp; weight: number }[] = [
  {
    pattern:
      /^(bbc|sky sports|the athletic|the new york times|espn|the guardian|reuters|associated press|ap news|the telegraph|the times|the independent)/i,
    weight: 9,
  },
  {
    pattern: /(fabrizio romano|david ornstein|transfermarkt|sky sports|bbc)/i,
    weight: 5,
  },
  {
    pattern: /(goal|90min|dazn|fourfourtwo|talksport|the mirror|daily mail|the sun|express|yahoo|sports illustrated|livescore)/i,
    weight: 2,
  },
]

const BIG_NAME_PATTERN =
  /man utd|man united|manchester united|man city|manchester city|liverpool|arsenal|chelsea|tottenham|spurs|real madrid|barcelona|bayern|psg|paris saint-germain|juventus|inter|ac milan|newcastle|haaland|mbapp[eé]|salah|vinicius|bellingham|ronaldo|messi|yamal|saka|palmer/i

function topicWeight(title: string): number {
  const lower = title.toLowerCase()
  let total = 0
  for (const rule of TOPIC_RULES) {
    if (rule.pattern.test(lower)) total += rule.weight
  }
  if (/romano|ornstein/.test(lower)) total += 5
  return clamp(total, -18, 18)
}

function sourceWeight(source: string): number {
  let total = 0
  for (const rule of SOURCE_RULES) {
    if (rule.pattern.test(source)) total += rule.weight
  }
  return Math.min(total, 12)
}

function baseInterest(item: RawNewsItem, nowMs: number, boostTerms: string[]): number {
  const published = new Date(item.publishedAt).getTime()
  const hours = Number.isFinite(published)
    ? Math.max(0, (nowMs - published) / 3_600_000)
    : 24
  let score = Math.max(0, 42 - hours * 1.8)
  score += sourceWeight(item.source)
  score += topicWeight(item.title)

  const lower = item.title.toLowerCase()
  if (BIG_NAME_PATTERN.test(lower)) score += 5
  for (const term of boostTerms) {
    if (term.length >= 4 && lower.includes(term)) score += 6
  }
  return score
}

function rankNews(groups: RawNewsItem[][], options: {
  nowMs: number
  limit: number
  boostTerms?: string[]
}): InsiderItem[] {
  const clusters = clusterNews(uniqueNews(groups))
  const ranked = clusters.map((cluster) => {
    const coverage = new Set(
      cluster.items.map((item) => item.source.toLowerCase()),
    ).size
    const scored = cluster.items
      .map((item) => ({
        item,
        score: baseInterest(item, options.nowMs, options.boostTerms ?? []),
      }))
      .sort((a, b) => b.score - a.score)
    const lead = scored[0]
    const total = lead.score + Math.min(20, Math.max(0, coverage - 1) * 7)
    return {
      item: toInsiderItem(lead.item, options.nowMs, total, coverage),
      total,
    }
  })

  ranked.sort((a, b) => b.total - a.total || b.item.publishedAt.localeCompare(a.item.publishedAt))
  return ranked.slice(0, options.limit).map((entry) => entry.item)
}

const INSIDER_QUERIES = [
  '"Fabrizio Romano" football',
  'David Ornstein football',
  '"Premier League" transfer OR injury OR sacked when:2d',
  '"Champions League" OR "Europa League" football when:2d',
  'football transfer signing OR medical OR bid when:1d',
]

const INSIDER_WIRE_TTL_MS = REVALIDATE_SECONDS * 1000

type InsiderWireSnapshot = {
  items: InsiderItem[]
  expiresAt: number
}

let insiderWireSnapshot: InsiderWireSnapshot | null = null
let insiderWireRequest: Promise<InsiderItem[]> | null = null

async function loadInsiderWire(nowMs: number): Promise<InsiderItem[]> {
  try {
    const settled = await Promise.allSettled(
      INSIDER_QUERIES.map((query) => fetchNewsQuery(query)),
    )
    const groups = settled
      .filter((result): result is PromiseFulfilledResult<RawNewsItem[]> => result.status === 'fulfilled')
      .map((result) => result.value)
    const ranked = rankNews(groups, { nowMs, limit: WIRE_LIMIT })
    if (!ranked.length) return FALLBACK_INSIDER_ITEMS
    return ranked
  } catch (error) {
    console.log('[v0] Insider wire unavailable:', error)
    return FALLBACK_INSIDER_ITEMS
  }
}

// The RSS feed re-ranks between requests, so two renders seconds apart can
// return a different top list. Serving one snapshot per window keeps the wire
// identical across every render of the same matchweek (including the render
// that can land mid-hydration) and stops the relative time labels drifting.
export async function getInsiderWire(): Promise<InsiderItem[]> {
  const nowMs = Date.now()
  if (insiderWireSnapshot && insiderWireSnapshot.expiresAt > nowMs) {
    return insiderWireSnapshot.items
  }

  if (!insiderWireRequest) {
    const requestedAt = nowMs
    insiderWireRequest = loadInsiderWire(requestedAt)
      .then((items) => {
        insiderWireSnapshot = {
          items,
          expiresAt: requestedAt + INSIDER_WIRE_TTL_MS,
        }
        return items
      })
      .finally(() => {
        insiderWireRequest = null
      })
  }

  return insiderWireRequest
}

const GENERIC_TEAM_WORDS = new Set([
  'united', 'city', 'town', 'county', 'athletic', 'sporting', 'club', 'football',
  'rovers', 'wanderers', 'albion', 'hove', 'park', 'stadium', 'the', 'and', 'fc',
])

function teamBoostTerms(names: string[]): string[] {
  const terms = new Set<string>()
  for (const name of names) {
    for (const word of name.toLowerCase().split(/[^a-z]+/)) {
      if (word.length >= 5 && !GENERIC_TEAM_WORDS.has(word)) terms.add(word)
    }
  }
  return [...terms]
}

export async function getTeamNews(
  homeName: string,
  awayName: string,
): Promise<TeamNewsItem[]> {
  const queries = [
    `"${homeName}" "${awayName}" team news OR injury OR lineup`,
    `"${homeName}" "${awayName}" transfer OR Romano OR Ornstein`,
  ]
  try {
    const settled = await Promise.allSettled(queries.map((query) => fetchNewsQuery(query)))
    const groups = settled
      .filter((result): result is PromiseFulfilledResult<RawNewsItem[]> => result.status === 'fulfilled')
      .map((result) => result.value)
    const nowMs = Date.now()
    const boostTerms = teamBoostTerms([homeName, awayName])
    let ranked = rankNews(groups, { nowMs, limit: 4, boostTerms })
    if (!ranked.length) {
      ranked = rankNews([await fetchNewsQuery(`"${homeName}" "${awayName}" football`)], {
        nowMs,
        limit: 4,
        boostTerms,
      })
    }
    return ranked
  } catch (error) {
    console.log('[v0] Team news unavailable:', homeName, awayName, error)
    return []
  }
}
