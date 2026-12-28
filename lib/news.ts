import {
  decodeEntities,
  formatRelativeTime,
  slugSafe,
  stripTags,
} from './format'
import type { InsiderItem, TeamNewsItem } from './types'

const RSS_ROOT = 'https://news.google.com/rss/search?q='
const RSS_SUFFIX = '&hl=en-US&gl=US&ceid=US:en'
const REVALIDATE_SECONDS = 300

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
    /(injur|team news|line-?up|suspens|fitness|return|ruled out|doubt)/.test(lower)
  ) {
    return 'Squad watch'
  }
  if (/(transfer|sign|loan|bid|deal|move|contract|target|fee|window)/.test(lower)) {
    return 'Market'
  }
  if (/(predicted|preview|odds|tips|how to watch)/.test(lower)) {
    return 'Matchday'
  }
  return 'Talking point'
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
      const source = decodeEntities(stripTags(rawSource)).trim()
      let title = decodeEntities(stripTags(rawTitle)).trim()
      if (source) {
        title = title.replace(new RegExp(`\\s+-\\s+${escapeRegExp(source)}$`, 'i'), '').trim()
      }
      const url = decodeEntities(rawLink).trim()
      const published = new Date(rawDate)
      const publishedAt = Number.isNaN(published.getTime())
        ? new Date().toISOString()
        : published.toISOString()
      return { title, source: source || 'Google News', url, publishedAt }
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

function toInsiderItem(item: RawNewsItem, nowMs: number): InsiderItem {
  return {
    id: slugSafe(`${item.source}-${item.title}`).slice(0, 72),
    title: item.title,
    source: item.source,
    url: item.url,
    publishedAt: item.publishedAt,
    timeLabel: formatRelativeTime(item.publishedAt, nowMs),
    tag: classifyHeadline(item.title),
  }
}

function mergeNews(groups: RawNewsItem[][], limit: number): RawNewsItem[] {
  const seen = new Set<string>()
  const merged: RawNewsItem[] = []
  for (const item of groups.flat()) {
    const key = item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
    if (!key || seen.has(key)) continue
    seen.add(key)
    merged.push(item)
  }
  return merged
    .sort((a, b) => {
      const byTime =
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      if (byTime !== 0) return byTime
      return a.title.localeCompare(b.title)
    })
    .slice(0, limit)
}

const INSIDER_WIRE_TTL_MS = REVALIDATE_SECONDS * 1000

type InsiderWireSnapshot = {
  items: InsiderItem[]
  expiresAt: number
}

let insiderWireSnapshot: InsiderWireSnapshot | null = null
let insiderWireRequest: Promise<InsiderItem[]> | null = null

async function loadInsiderWire(nowMs: number): Promise<InsiderItem[]> {
  const queries = [
    '"Fabrizio Romano" football',
    'David Ornstein football',
    '"Fabrizio Romano" transfer news',
  ]
  try {
    const settled = await Promise.allSettled(queries.map((query) => fetchNewsQuery(query)))
    const groups = settled
      .filter((result): result is PromiseFulfilledResult<RawNewsItem[]> => result.status === 'fulfilled')
      .map((result) => result.value)
    const merged = mergeNews(groups, 5)
    if (!merged.length) return FALLBACK_INSIDER_ITEMS
    return merged.map((item) => toInsiderItem(item, nowMs))
  } catch (error) {
    console.log('[v0] Insider wire unavailable:', error)
    return FALLBACK_INSIDER_ITEMS
  }
}

// The RSS feed re-ranks between requests, so two renders seconds apart can
// return a different top five. Serving one snapshot per window keeps the wire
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
    let groups = settled
      .filter((result): result is PromiseFulfilledResult<RawNewsItem[]> => result.status === 'fulfilled')
      .map((result) => result.value)
    let merged = mergeNews(groups, 4)
    if (!merged.length) {
      merged = mergeNews([await fetchNewsQuery(`"${homeName}" "${awayName}" football`)], 4)
    }
    const nowMs = Date.now()
    return merged.map((item) => toInsiderItem(item, nowMs))
  } catch (error) {
    console.log('[v0] Team news unavailable:', homeName, awayName, error)
    return []
  }
}
