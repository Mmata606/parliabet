import { Gauge, Layers, Plus, ShieldCheck, Target } from 'lucide-react'

const STEPS = [
  {
    number: '01',
    title: 'Rate the teams',
    icon: Gauge,
    body: 'Every side gets attack and defence scores from goals for and against, points per game and last-five form. Table pressure adds a small urgency nudge — never a magic switch.',
  },
  {
    number: '02',
    title: 'Find the goal line',
    icon: Target,
    body: 'The two ratings meet in a Poisson score matrix with home advantage and a low-score correlation. Out come expected goals for both teams and the most likely scorelines.',
  },
  {
    number: '03',
    title: 'Price the whole card',
    icon: Layers,
    body: 'One matrix powers straight win, double chance, draw no bet, over/under, BTTS, team goals, first-half markets and correct scores. Every percentage comes from the same game.',
  },
  {
    number: '04',
    title: 'Apply the Plus 1 rule',
    icon: Plus,
    body: 'BTTS is checked first in every fixture. Clear 56% and it is the Plus 1. If not, the strongest secondary angle takes the slot. It is a second read, not a banker clone.',
  },
]

export function Methodology() {
  return (
    <section
      id="model"
      aria-labelledby="model-title"
      className="scroll-mt-40 lg:scroll-mt-28"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="relative min-h-[340px] min-w-0 overflow-hidden rounded-3xl bg-ink lg:col-span-5">
          <img
            src="/images/stadium-night.png"
            alt="A floodlit football stadium and empty stands before a night match"
            width={1344}
            height={768}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-ink/5"
          />
          <div className="relative flex min-h-[340px] flex-col justify-end p-6 text-paper sm:p-8 lg:min-h-full">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
              Under the hood
            </p>
            <h2
              id="model-title"
              className="mt-3 max-w-md text-balance font-display text-4xl font-extrabold leading-[0.96] tracking-[-0.055em] sm:text-5xl"
            >
              The read behind the read.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-paper/75">
              No black box, no borrowed certainty. A transparent goal model
              turns current league output into probabilities for every market
              on the card.
            </p>
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          {STEPS.map((step) => {
            const Icon = step.icon
            return (
              <article
                key={step.number}
                className="flex flex-col rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground">
                    {step.number}
                  </span>
                  <span className="grid size-10 place-items-center rounded-full bg-secondary text-ink">
                    <Icon aria-hidden="true" className="size-[18px]" />
                  </span>
                </div>
                <h3 className="mt-7 font-display text-[22px] font-extrabold leading-none tracking-[-0.035em]">
                  {step.title}
                </h3>
                <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
              </article>
            )
          })}
        </div>
      </div>

      <div className="mt-4 grid gap-3 rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck aria-hidden="true" className="size-4 text-moss" />
            <h3 className="font-display text-sm font-bold tracking-tight">
              Ratings, not borrowed labels
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Parliabet team and player ratings are our own, built from ESPN
            table and season output. Sofascore&apos;s ratings feed is not
            connected here, so we never relabel our estimates as Sofascore
            ratings.
          </p>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <Target aria-hidden="true" className="size-4 text-moss" />
            <h3 className="font-display text-sm font-bold tracking-tight">
              What the engine cannot see
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Confirmed lineups, late injuries, red cards, weather and referee
            style are not priced. Treat every fixture read as a pre-lineup
            view and re-check the team sheet before acting on it.
          </p>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <Plus aria-hidden="true" className="size-4 text-moss" />
            <h3 className="font-display text-sm font-bold tracking-tight">
              No guarantees. Ever.
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            A 72% favourite still loses roughly three times in ten. Parliabet
            publishes probabilities, not promises. 18+; set limits, use
            licensed operators and never stake more than you can afford to
            lose.
          </p>
        </div>
      </div>
    </section>
  )
}
