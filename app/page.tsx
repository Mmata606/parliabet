import { FeaturedStories } from '@/components/featured-stories'
import { Hero } from '@/components/hero'
import { InsiderWire } from '@/components/insider-wire'
import { MatchdayBoard } from '@/components/matchday-board'
import { Methodology } from '@/components/methodology'
import { PlusOneRail } from '@/components/plus-one-rail'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { SponsorSlot } from '@/components/sponsor-slot'
import { toBoardFixture } from '@/lib/board'
import { getMatchweek } from '@/lib/feed'

export const revalidate = 120

export default async function Page() {
  const matchweek = await getMatchweek()
  const boardFixtures = matchweek.fixtures.map(toBoardFixture)
  const topPick =
    matchweek.fixtures.find((fixture) => fixture.id === matchweek.topPickId) ??
    matchweek.fixtures[0] ??
    null
  const plusOneFixtures = matchweek.plusOneIds
    .map((id) => matchweek.fixtures.find((fixture) => fixture.id === id))
    .filter((fixture): fixture is NonNullable<typeof fixture> => Boolean(fixture))
  const activeLeagueCount = matchweek.leagues.filter((league) => league.count > 0).length
  const featuredStories = matchweek.insiderWire.slice(0, 4)
  const wireStories =
    matchweek.insiderWire.length > 4
      ? matchweek.insiderWire.slice(4, 9)
      : matchweek.insiderWire

  return (
    <>
      <SiteHeader />
      <main>
        <Hero
          matchweek={matchweek}
          topPick={topPick}
          fixtureCount={matchweek.fixtures.length}
          leagueCount={activeLeagueCount}
        />

        <FeaturedStories items={featuredStories} />

        <div className="mx-auto mt-5 max-w-[1440px] px-4 sm:px-6 lg:mt-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-6">
            <div className="flex min-w-0 flex-col gap-5 lg:col-span-8">
              <MatchdayBoard
                fixtures={boardFixtures}
                dates={matchweek.dates}
                leagues={matchweek.leagues}
                defaultDateKey={matchweek.defaultDateKey}
                generatedAt={matchweek.generatedAt}
                dataMode={matchweek.dataMode}
                dataNote={matchweek.dataNote}
              />
              <SponsorSlot variant="inline" />
            </div>

            <aside
              aria-label="Model extras, reporting and partners"
              className="flex min-w-0 flex-col gap-5 lg:col-span-4"
            >
              <PlusOneRail fixtures={plusOneFixtures} />
              <InsiderWire id="wire" items={wireStories} compact />
              <SponsorSlot variant="panel" />
            </aside>
          </div>

          <div className="mt-12 lg:mt-16">
            <Methodology />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
