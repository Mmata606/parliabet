import type { BoardFixture, EnrichedFixture } from './types'

export function toBoardFixture(fixture: EnrichedFixture): BoardFixture {
  return {
    id: fixture.id,
    dateKey: fixture.dateKey,
    date: fixture.date,
    leagueSlug: fixture.leagueSlug,
    leagueShortName: fixture.leagueShortName,
    leagueCode: fixture.leagueCode,
    leagueCountry: fixture.leagueCountry,
    venue: fixture.venue,
    status: fixture.status,
    statusDetail: fixture.statusDetail,
    progress: fixture.progress,
    home: {
      name: fixture.home.name,
      shortName: fixture.home.shortName,
      logo: fixture.home.logo,
      form: fixture.home.form,
    },
    away: {
      name: fixture.away.name,
      shortName: fixture.away.shortName,
      logo: fixture.away.logo,
      form: fixture.away.form,
    },
    homeScore: fixture.homeScore,
    awayScore: fixture.awayScore,
    homeWin: fixture.prediction.homeWin,
    draw: fixture.prediction.draw,
    awayWin: fixture.prediction.awayWin,
    banker: {
      label: fixture.prediction.banker.label,
      shortLabel: fixture.prediction.banker.shortLabel,
      probability: fixture.prediction.banker.probability,
      side: fixture.prediction.banker.side,
    },
    plusOne: {
      label: fixture.prediction.plusOne.label,
      shortLabel: fixture.prediction.plusOne.shortLabel,
      probability: fixture.prediction.plusOne.probability,
      rule: fixture.prediction.plusOneRule,
    },
    predictedHome: fixture.prediction.goals.predictedHome,
    predictedAway: fixture.prediction.goals.predictedAway,
    totalXg: fixture.prediction.goals.totalXg,
  }
}
