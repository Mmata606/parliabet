import type { Metadata } from 'next'
import Link from 'next/link'
import {
  AWAY_AVG_START,
  DEFAULT_ELO_WEIGHT,
  ELO_HOME_ADVANTAGE,
  ELO_K,
  ELO_START,
  GOAL_AVG_RATE,
  GOAL_LEARNING_RATE,
  HOME_AVG_START,
} from '@/lib/engine'

export const metadata: Metadata = {
  title: 'How the model works',
  description:
    'The Parliabet engine: Elo ratings, attack and defence goal strength, Elo-tilted expected goals and a Poisson score matrix, replayed without same-day leakage.',
}

const indicators = [
  {
    name: 'Elo rating',
    text: `Every team starts at ${ELO_START}. After each recorded result the home side's expected score is 1 / (1 + 10^((Away − Home − ${ELO_HOME_ADVANTAGE}) / 400)). Both ratings move by K × (actual − expected) with K = ${ELO_K}, opposite in sign so the pair stays zero-sum.`,
    display: 'Displayed pre-kickoff on every fixture; also tilts expected goals.',
  },
  {
    name: 'Goal strength (attack & defence)',
    text: `Attack and defence multipliers start at 1.00, with league home and away scoring averages starting at ${HOME_AVG_START} and ${AWAY_AVG_START}. Expected goals before a match are league average × own attack × opponent defence. Each result updates the four multipliers by 1 + ${GOAL_LEARNING_RATE} × (goals ÷ expected − 1), clamped to 0.3–3.0, and nudges the league averages ${GOAL_AVG_RATE * 100}% toward the observed score.`,
    display: 'Displayed pre-kickoff and trended over time.',
  },
  {
    name: 'Form',
    text: 'Points per game over a team’s last five recorded matches (3 for a win, 1 for a draw).',
    display: 'Displayed only — it never enters the probability calculation.',
  },
  {
    name: 'Rest',
    text: 'Days between the previous recorded match and this kickoff.',
    display: 'Displayed only — it never enters the probability calculation.',
  },
]

const steps = [
  {
    step: '1',
    title: 'Lock in the call',
    text: 'Before any match on a given Africa/Johannesburg calendar day is played, the engine predicts every fixture that day from the ratings as they stood at the start of the day.',
  },
  {
    step: '2',
    title: 'Tilt expected goals by Elo',
    text: `tilt = 10^(${DEFAULT_ELO_WEIGHT} × (EloHome − EloAway) / 400). Home expected goals are multiplied by the tilt; away expected goals are divided by it.`,
  },
  {
    step: '3',
    title: 'Build the score matrix',
    text: 'Home and away goals are treated as independent Poisson variables over 0–10 goals. Each cell is a scoreline probability; cells are summed into home win, draw and away win and normalised to add up to 100%.',
  },
  {
    step: '4',
    title: 'Only then apply results',
    text: 'Once the whole day has been predicted, every completed fixture on that day updates the indicators for the next day. A match can never see another match from the same calendar day.',
  },
]

export default function MethodPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <p className="font-mono text-xs tracking-[0.2em] text-home uppercase">Method</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
        One engine, four indicators, no same-day leakage
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-pretty text-muted-foreground">
        Every probability on the board is produced by the same deterministic replay of imported
        results. There are no hand-set prices: change the fixtures and every rating, call and chart
        changes with them.
      </p>

      <section aria-labelledby="indicators-heading" className="mt-8">
        <h2 id="indicators-heading" className="text-lg font-semibold tracking-tight">
          Indicators
        </h2>
        <dl className="mt-3 flex flex-col gap-3">
          {indicators.map((indicator) => (
            <div key={indicator.name} className="panel rounded-lg p-4">
              <dt className="text-sm font-semibold">{indicator.name}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {indicator.text}
              </dd>
              <dd className="mt-2 font-mono text-[11px] tracking-wide text-muted-foreground uppercase">
                {indicator.display}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="steps-heading" className="mt-10">
        <h2 id="steps-heading" className="text-lg font-semibold tracking-tight">
          How a match gets its probabilities
        </h2>
        <ol className="mt-3 flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border">
          {steps.map((item) => (
            <li key={item.step} className="flex gap-4 bg-card p-4">
              <span className="font-mono text-xs text-home">{item.step}</span>
              <div>
                <h3 className="text-sm font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="data-heading" className="mt-10">
        <h2 id="data-heading" className="text-lg font-semibold tracking-tight">
          Data rules
        </h2>
        <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-muted-foreground">
          <li>
            Results arrive only through the administrator CSV import. Date-only rows are stored with
            a 15:00 SAST kickoff; every time on the board is shown in SAST.
          </li>
          <li>
            Duplicate fixtures — same league, home team, away team and match day — are rejected, as
            are rows with missing teams, equal home and away teams, or non-numeric scores.
          </li>
          <li>
            Fixtures flagged <span className="font-mono text-[11px] tracking-widest text-away uppercase">DEMO</span>{' '}
            are synthetic sample data for fictional clubs and are never mixed with real imports
            silently: a league is either imported or DEMO.
          </li>
          <li>
            A single league is replayed as one rating pool. Importing another competition adds its
            teams to the same pool, so cross-league ratings start from 1500 and 1.00 like everyone
            else.
          </li>
        </ul>
      </section>

      <div className="mt-10 flex flex-wrap items-center gap-4 border-t border-border pt-5">
        <Link
          href="/"
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 font-mono text-xs font-semibold tracking-widest text-primary-foreground uppercase transition-opacity hover:opacity-90"
        >
          Back to the board
        </Link>
        <p className="text-xs text-muted-foreground">
          Statistical estimates only — not betting advice.
        </p>
      </div>
    </main>
  )
}
