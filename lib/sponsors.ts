export type Sponsor = {
  name: string
  monogram: string
  url: string
  tagline: string
  meta: string
}

export const SPONSORS: Sponsor[] = [
  {
    name: 'Betway',
    monogram: 'BW',
    url: 'https://www.betway.co.za/',
    tagline: 'Live sports & match markets',
    meta: 'Sportsbook',
  },
  {
    name: 'Betxchange',
    monogram: 'BX',
    url: 'https://www.betxchange.co.za/',
    tagline: 'South African sports betting',
    meta: 'Sportsbook',
  },
  {
    name: 'Easybet',
    monogram: 'EB',
    url: 'https://easybet.co.za/',
    tagline: 'Mobile-first sports betting',
    meta: 'Mobile app',
  },
  {
    name: 'Hollywoodbets',
    monogram: 'HB',
    url: 'https://www.hollywoodbets.net/',
    tagline: 'Pools, sports & live betting',
    meta: 'Sports & pools',
  },
]

export const SPONSOR_DISCLOSURE = 'Sponsored placement · 18+ · T&Cs apply'
