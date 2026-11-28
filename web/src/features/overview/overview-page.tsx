import { RefreshCw, TriangleAlert } from "lucide-react"
import { Link } from "react-router"

import { api } from "@/api/client"
import type { OverviewAnswer } from "@/api/types"
import { useChange, useOverview, useSettings } from "@/app/queries"
import { LoadError } from "@/components/load-error"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { causeColour } from "@/lib/causes"
import { causeName, percent, weekLabel } from "@/lib/format"

import { CausesByWeekChart, CrashShareChart } from "./charts"

interface FetchAnswer {
  fetched: { added: number; failed: string[] }
  sorted: number
  needsPerson: number
  sortingSkipped: boolean
}

export function OverviewPage() {
  const overview = useOverview()
  const settings = useSettings()
  const fetchNew = useChange(() => api<FetchAnswer>("/api/fetch", { method: "POST" }))
  if (overview.error) return <LoadError error={overview.error} />
  if (!overview.data) return <OverviewSkeleton />
  const noApp = settings.data && !settings.data.googlePlayId && !settings.data.appStoreId
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[1.375rem] leading-tight font-semibold tracking-[-0.015em]">
          Overview: week of {weekLabel(overview.data.summary.overview.week)}
        </h1>
        <Button disabled={fetchNew.isPending || noApp} onClick={() => fetchNew.mutate(undefined)}>
          <RefreshCw className={fetchNew.isPending ? "animate-spin" : undefined} aria-hidden />
          {fetchNew.isPending ? "Fetching…" : "Fetch new reviews"}
        </Button>
      </div>
      {noApp && (
        <p className="text-sm text-muted-foreground">
          Choose the app to watch on the{" "}
          <Link className="underline" to="/settings">
            settings page
          </Link>
          .
        </p>
      )}
      {fetchNew.data && <FetchResult answer={fetchNew.data} />}
      {fetchNew.error && (
        <p role="alert" className="text-sm text-destructive">
          {fetchNew.error.message}
        </p>
      )}
      <Numbers data={overview.data} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="lg:col-start-1 lg:row-start-1">
          <CardContent>
            <CausesByWeekChart
              bars={overview.data.causesByWeek}
              causes={overview.data.causes}
              spikes={overview.data.summary.weeklySpikes}
            />
          </CardContent>
        </Card>
        <div className="space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Spikes data={overview.data} />
          <TopCauses data={overview.data} />
        </div>
        <Card className="lg:col-start-1 lg:row-start-2">
          <CardContent>
            <CrashShareChart
              points={overview.data.crashShareByVersion}
              spikes={overview.data.summary.versionSpikes}
            />
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

function OverviewSkeleton() {
  return (
    <section className="space-y-5" aria-busy="true" aria-label="Loading the overview">
      <Skeleton className="h-7 w-72" />
      <Skeleton className="h-20 w-full" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Skeleton className="h-96" />
        <Skeleton className="h-60" />
      </div>
    </section>
  )
}

function FetchResult({ answer }: { answer: FetchAnswer }) {
  return (
    <p className="text-sm" role="status">
      {answer.fetched.added} new reviews
      {answer.sortingSkipped
        ? "; not sorted, because the API key isn't set."
        : `; ${answer.sorted} sorted, ${answer.needsPerson} left for a person.`}
      {answer.fetched.failed.map((failure) => (
        <span key={failure} className="block text-destructive">
          {failure}
        </span>
      ))}
    </p>
  )
}

/** This week's four numbers, in one strip; three of them open their reviews. */
function Numbers({ data }: { data: OverviewAnswer }) {
  const week = data.summary.overview
  const tiles: { label: string; value: string; note?: string; to?: string }[] = [
    { label: "Reviews this week", value: String(week.reviews), to: `/reviews?week=${week.week}` },
    {
      label: "Answered",
      value: week.shareAnswered === null ? "—" : percent(week.shareAnswered),
      note:
        week.shareAnswered === null
          ? "the stores don't say"
          : `${week.answered} of ${week.replyKnown}`,
    },
    {
      label: "Waiting for a person",
      value: String(week.needsPerson),
      to: `/reviews?week=${week.week}&waiting=needs_person`,
    },
    {
      label: "Not sorted yet",
      value: String(week.unsorted),
      to: `/reviews?week=${week.week}&waiting=unsorted`,
    },
  ]
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-border ring-1 ring-foreground/10 md:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.label} className="flex flex-col gap-0.5 bg-card px-4 py-3">
          <dt className="text-[0.8125rem] text-muted-foreground">
            {tile.to ? (
              <Link className="hover:text-foreground hover:underline" to={tile.to}>
                {tile.label}
              </Link>
            ) : (
              tile.label
            )}
          </dt>
          <dd className="flex items-baseline gap-2">
            <span className="text-2xl leading-tight font-semibold tracking-[-0.01em]">
              {tile.value}
            </span>
            {tile.note && <span className="text-xs text-muted-foreground">{tile.note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function TopCauses({ data }: { data: OverviewAnswer }) {
  const week = data.summary.overview
  const most = Math.max(1, ...week.topCauses.map((top) => top.count))
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="text-[0.9375rem] font-semibold">Top causes this week</CardTitle>
      </CardHeader>
      <CardContent>
        {week.topCauses.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sorted reviews this week yet.</p>
        ) : (
          <ol className="space-y-2.5">
            {week.topCauses.map((top) => (
              <li key={top.cause} className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-[2px]"
                    style={{ background: causeColour(data.causes, top.cause) }}
                  />
                  <Link
                    className="flex-1 hover:underline"
                    to={`/reviews?cause=${top.cause}&week=${week.week}`}
                  >
                    {causeName(data.causes, top.cause)}
                  </Link>
                  <span className="text-muted-foreground tabular-nums">{top.count}</span>
                </div>
                <div className="ml-[1.125rem] h-1 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${String((top.count / most) * 100)}%`,
                      background: causeColour(data.causes, top.cause),
                    }}
                  />
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}

/** The spikes, newest first, each flagged like the warnings on the chart. */
function Spikes({ data }: { data: OverviewAnswer }) {
  const { weeklySpikes, versionSpikes } = data.summary
  const none = weeklySpikes.length === 0 && versionSpikes.length === 0
  return (
    <Card size="sm" className={none ? undefined : "ring-destructive/30"}>
      <CardHeader>
        <CardTitle className="text-[0.9375rem] font-semibold">Spikes</CardTitle>
      </CardHeader>
      <CardContent className="text-sm">
        {none && <p className="text-muted-foreground">No spikes.</p>}
        <ul className="space-y-3">
          {weeklySpikes.slice(0, 5).map((spike) => (
            <li key={`${spike.cause}:${spike.week}`} className="flex gap-2">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
              <div>
                <Link
                  className="font-medium hover:underline"
                  to={`/reviews?cause=${spike.cause}&week=${spike.week}`}
                >
                  {causeName(data.causes, spike.cause)}, week of {weekLabel(spike.week)}
                </Link>
                <span className="text-muted-foreground">
                  : {spike.count} reviews, against {spike.previousAverage.toFixed(1)} a week before
                </span>
              </div>
            </li>
          ))}
          {versionSpikes.slice(0, 5).map((spike) => (
            <li key={spike.version} className="flex gap-2">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
              <div>
                <Link
                  className="font-medium hover:underline"
                  to={`/reviews?cause=crash&version=${encodeURIComponent(spike.version)}`}
                >
                  Crashes in version {spike.version}
                </Link>
                <span className="text-muted-foreground">
                  : {percent(spike.crashShare)} of its reviews, against{" "}
                  {percent(spike.previousCrashShare)} in {spike.previousVersion}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
