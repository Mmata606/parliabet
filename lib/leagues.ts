export type League = {
  slug: string
  name: string
  shortName: string
  country: string
  countryCode: string
}

export const LEAGUES: League[] = [
  {
    slug: 'eng.1',
    name: 'English Premier League',
    shortName: 'Premier League',
    country: 'England',
    countryCode: 'ENG',
  },
  {
    slug: 'eng.2',
    name: 'English Championship',
    shortName: 'Championship',
    country: 'England',
    countryCode: 'ENG',
  },
  {
    slug: 'esp.1',
    name: 'Spanish La Liga',
    shortName: 'La Liga',
    country: 'Spain',
    countryCode: 'ESP',
  },
  {
    slug: 'ita.1',
    name: 'Italian Serie A',
    shortName: 'Serie A',
    country: 'Italy',
    countryCode: 'ITA',
  },
  {
    slug: 'ger.1',
    name: 'German Bundesliga',
    shortName: 'Bundesliga',
    country: 'Germany',
    countryCode: 'GER',
  },
  {
    slug: 'fra.1',
    name: 'French Ligue 1',
    shortName: 'Ligue 1',
    country: 'France',
    countryCode: 'FRA',
  },
  {
    slug: 'por.1',
    name: 'Portuguese Primeira Liga',
    shortName: 'Primeira Liga',
    country: 'Portugal',
    countryCode: 'POR',
  },
]

export const LEAGUE_BY_SLUG = Object.fromEntries(
  LEAGUES.map((league) => [league.slug, league]),
) as Record<string, League>

export const TIME_ZONE = 'Africa/Johannesburg'
export const TIME_ZONE_LABEL = 'SAST'
