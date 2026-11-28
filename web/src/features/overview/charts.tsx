import { TriangleAlert } from "lucide-react"
import { useState } from "react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import type { CauseName, OverviewAnswer, VersionPoint, WeekBar } from "@/api/types"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CRASH, causeColours, OTHER } from "@/lib/causes"
import { causeName, percent, weekLabel } from "@/lib/format"

type WeeklySpike = OverviewAnswer["summary"]["weeklySpikes"][number]
type VersionSpike = OverviewAnswer["summary"]["versionSpikes"][number]

const FOLDED = "other causes"

const axis = { fontSize: 12, fill: "var(--muted-foreground)" }

/** Each cause keeps one colour, always the same, so a cause never changes
 *  colour as others come and go (`causeColours`). Crash is stacked first, on
 *  the baseline; causes without a colour of their own are folded, with
 *  `other`, into "Other causes" on top. */
export function foldCauses(bars: readonly WeekBar[], causes: readonly CauseName[]) {
  const colours = causeColours(causes)
  const seen = new Set(bars.flatMap((bar) => Object.keys(bar.counts)))
  const folded = [...seen].some((id) => !colours.get(id))
  const keyOf = (id: string) => (colours.get(id) && !(folded && id === OTHER) ? id : FOLDED)
  const order = [
    ...causes.filter((cause) => cause.id === CRASH),
    ...causes.filter((cause) => cause.id !== CRASH && cause.id !== OTHER),
    ...causes.filter((cause) => cause.id === OTHER),
  ]
  const shown = order
    .filter((cause) => seen.has(cause.id) && keyOf(cause.id) === cause.id)
    .map((cause) => ({ id: cause.id, colour: colours.get(cause.id) ?? "var(--cause-other)" }))
  const rows = bars.map((bar) => {
    const row: Record<string, number | string> = { week: weekLabel(bar.week) }
    for (const [cause, count] of Object.entries(bar.counts)) {
      const key = keyOf(cause)
      row[key] = Number(row[key] ?? 0) + count
    }
    return row
  })
  return { shown, folded, rows }
}

/** A run of spike weeks for one cause, as week positions on the chart. */
export interface SpikeRun {
  cause: string
  from: number
  to: number
}

/** The weekly spikes inside the chart's weeks, joined into runs of
 *  consecutive weeks per cause, oldest first. */
export function spikeRuns(bars: readonly WeekBar[], spikes: readonly WeeklySpike[]): SpikeRun[] {
  const position = new Map(bars.map((bar, index) => [bar.week, index]))
  const runs: SpikeRun[] = []
  const inChart = spikes
    .flatMap((spike) => {
      const at = position.get(spike.week)
      return at === undefined ? [] : [{ cause: spike.cause, at }]
    })
    .sort((a, b) => a.cause.localeCompare(b.cause) || a.at - b.at)
  for (const { cause, at } of inChart) {
    const last = runs.at(-1)
    if (last && last.cause === cause && last.to === at - 1) last.to = at
    else runs.push({ cause, from: at, to: at })
  }
  return runs.sort((a, b) => a.from - b.from || a.cause.localeCompare(b.cause))
}

/** The signature chart: each cause a band stacked over the weeks, and a spike
 *  raised like a weather warning, a tinted band over the weeks it covers with
 *  a line where it began. Each week's counts sit at its middle; the bands run
 *  flat to the chart's edges. */
export function CausesByWeekChart({
  bars,
  causes,
  spikes,
}: {
  bars: WeekBar[]
  causes: CauseName[]
  spikes: WeeklySpike[]
}) {
  const [asTable, setAsTable] = useState(false)
  const { shown, folded, rows } = foldCauses(bars, causes)
  const runs = spikeRuns(bars, spikes)
  const series = [
    ...shown.map((cause) => ({
      key: cause.id,
      name: causeName(causes, cause.id),
      colour: cause.colour,
    })),
    ...(folded ? [{ key: FOLDED, name: "Other causes", colour: "var(--cause-other)" }] : []),
  ]
  const weeks = rows.length
  const bands = rows.flatMap((row, slot) => {
    // Every band has a count each week, so a week without a cause draws it
    // down to nothing instead of leaving a gap.
    const at = { ...Object.fromEntries(series.map((s) => [s.key, 0])), ...row, slot }
    if (slot === 0)
      return [
        { ...at, x: 0 },
        { ...at, x: 0.5 },
      ]
    if (slot === weeks - 1)
      return [
        { ...at, x: slot + 0.5 },
        { ...at, x: weeks },
      ]
    return [{ ...at, x: slot + 0.5 }]
  })
  const top = 34 + 18 * Math.max(0, runs.length - 1)
  return (
    <figure className="space-y-3">
      <figcaption className="flex items-center justify-between gap-2">
        <span className="text-[0.9375rem] font-semibold">Causes by week</span>
        <Button variant="ghost" size="sm" onClick={() => setAsTable(!asTable)}>
          {asTable ? "Show the chart" : "Show as a table"}
        </Button>
      </figcaption>
      {asTable ? (
        <DataTable
          headers={["Week", ...series.map((s) => s.name)]}
          rows={rows.map((row) => [
            String(row.week),
            ...series.map((s) => String(row[s.key] ?? 0)),
          ])}
        />
      ) : (
        <>
          <ResponsiveContainer width="100%" height={300 + top - 34}>
            <AreaChart data={bands} margin={{ top, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
              <XAxis
                dataKey="x"
                type="number"
                domain={[0, weeks]}
                ticks={rows.map((_, slot) => slot + 0.5)}
                tickFormatter={(x: number) => String(rows[Math.floor(x)]?.week ?? "")}
                interval="preserveStartEnd"
                minTickGap={8}
                tick={axis}
                tickLine={false}
                axisLine={{ stroke: "var(--chart-axis)" }}
              />
              <YAxis allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
              {runs.map((run) => (
                <ReferenceArea
                  key={`area:${run.cause}:${String(run.from)}`}
                  x1={run.from}
                  x2={run.to + 1}
                  fill="var(--spike-wash)"
                  fillOpacity={1}
                  ifOverflow="hidden"
                />
              ))}
              {series.map((s) => (
                <Area
                  key={s.key}
                  dataKey={s.key}
                  name={s.name}
                  stackId="causes"
                  type="monotone"
                  fill={s.colour}
                  fillOpacity={0.88}
                  stroke="var(--card)"
                  strokeWidth={1.5}
                  activeDot={false}
                  isAnimationActive={false}
                />
              ))}
              {runs.map((run, index) => (
                <ReferenceLine
                  key={`onset:${run.cause}:${String(run.from)}`}
                  x={run.from}
                  stroke="var(--spike)"
                  strokeWidth={1.5}
                  label={(props: { viewBox?: unknown }) => (
                    <SpikeFlag
                      viewBox={props.viewBox}
                      rise={18 * index}
                      toLeft={run.from / weeks > 0.6}
                      text={`Spike: ${causeName(causes, run.cause)}`}
                    />
                  )}
                />
              ))}
              <Tooltip
                cursor={{ stroke: "var(--chart-axis)" }}
                content={(props) => (
                  <WeekTip
                    active={props.active}
                    row={props.payload[0]?.payload as Row | undefined}
                    series={series}
                    runs={runs}
                    causes={causes}
                  />
                )}
              />
            </AreaChart>
          </ResponsiveContainer>
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs" aria-label="Causes">
            {series.map((s) => (
              <li key={s.key} className="flex items-center gap-1.5">
                <span
                  className="size-2.5 shrink-0 rounded-[2px]"
                  style={{ background: s.colour }}
                />
                {s.name}
              </li>
            ))}
          </ul>
        </>
      )}
    </figure>
  )
}

/** The warning flag on a spike's onset line: a short rise above the plot, an
 *  icon, and what spiked. Near the right edge the words sit left of the line. */
function SpikeFlag({
  viewBox,
  rise,
  toLeft,
  text,
}: {
  viewBox: unknown
  rise: number
  toLeft: boolean
  text: string
}) {
  const box = viewBox as { x?: number; y?: number } | undefined
  if (box?.x === undefined || box.y === undefined) return null
  const { x, y } = box
  const flagY = y - 22 - rise
  return (
    <g>
      <line x1={x} x2={x} y1={y} y2={flagY + 6} stroke="var(--spike)" strokeWidth={1.5} />
      <TriangleAlert
        x={x - 7}
        y={flagY - 7}
        width={14}
        height={14}
        stroke="var(--spike)"
        strokeWidth={2.25}
        aria-hidden
      />
      <text
        x={toLeft ? x - 11 : x + 11}
        y={flagY}
        dy="0.35em"
        textAnchor={toLeft ? "end" : "start"}
        fill="var(--spike)"
        fontSize={12}
        fontWeight={600}
      >
        {text}
      </text>
    </g>
  )
}

type Row = Record<string, number | string> & { slot: number }

function WeekTip({
  active,
  row,
  series,
  runs,
  causes,
}: {
  active: boolean
  row: Row | undefined
  series: { key: string; name: string; colour: string }[]
  runs: SpikeRun[]
  causes: CauseName[]
}) {
  if (!active || !row) return null
  const counted = series.filter((s) => Number(row[s.key] ?? 0) > 0).reverse()
  const spiking = runs.filter((run) => row.slot >= run.from && row.slot <= run.to)
  return (
    <div className="min-w-48 rounded-md border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md shadow-black/5">
      <p className="mb-1.5 font-semibold">Week of {String(row.week)}</p>
      {counted.length === 0 ? (
        <p className="text-muted-foreground">No sorted reviews.</p>
      ) : (
        <ul className="space-y-0.5">
          {counted.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span className="size-2 shrink-0 rounded-[2px]" style={{ background: s.colour }} />
              <span className="flex-1">{s.name}</span>
              <span className="tabular-nums">{String(row[s.key])}</span>
            </li>
          ))}
        </ul>
      )}
      {spiking.map((run) => (
        <p key={run.cause} className="mt-1.5 flex items-center gap-1 font-medium text-destructive">
          <TriangleAlert className="size-3" aria-hidden />
          Spike: {causeName(causes, run.cause)}
        </p>
      ))}
    </div>
  )
}

export function CrashShareChart({
  points,
  spikes,
}: {
  points: VersionPoint[]
  spikes: VersionSpike[]
}) {
  const [asTable, setAsTable] = useState(false)
  const rows = points.map((point) => ({ ...point, percent: Math.round(point.share * 100) }))
  const spiked = new Set(spikes.map((spike) => spike.version))
  return (
    <figure className="space-y-3">
      <figcaption className="flex items-center justify-between gap-2">
        <span className="text-[0.9375rem] font-semibold">
          Share of crash reviews by app version
        </span>
        <Button variant="ghost" size="sm" onClick={() => setAsTable(!asTable)}>
          {asTable ? "Show the chart" : "Show as a table"}
        </Button>
      </figcaption>
      {asTable ? (
        <DataTable
          headers={["Version", "Crash reviews", "Sorted reviews", "Share"]}
          rows={points.map((p) => [
            p.version,
            String(p.crashes),
            String(p.reviews),
            percent(p.share),
          ])}
        />
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={rows} margin={{ top: 34, right: 16, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="version"
              tick={axis}
              tickLine={false}
              axisLine={{ stroke: "var(--chart-axis)" }}
              padding={{ left: 24, right: 24 }}
            />
            <YAxis domain={[0, 100]} unit="%" tick={axis} tickLine={false} axisLine={false} />
            {[...spiked].map((version) => (
              <ReferenceLine
                key={version}
                x={version}
                stroke="var(--spike)"
                strokeWidth={1.5}
                label={(props: { viewBox?: unknown }) => (
                  <SpikeFlag
                    viewBox={props.viewBox}
                    rise={0}
                    toLeft={rows.findIndex((row) => row.version === version) >= rows.length / 2}
                    text={`Spike: version ${version}`}
                  />
                )}
              />
            ))}
            <Tooltip
              cursor={{ stroke: "var(--chart-axis)" }}
              contentStyle={tooltipStyle}
              formatter={(value, _name, item) => [
                `${String(value)}% (${String((item.payload as VersionPoint).crashes)} of ${String((item.payload as VersionPoint).reviews)})`,
                "Crash reviews",
              ]}
            />
            <Line
              dataKey="percent"
              stroke="var(--cause-crash)"
              strokeWidth={2}
              dot={{ r: 4, strokeWidth: 2, stroke: "var(--card)", fill: "var(--cause-crash)" }}
              activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--card)" }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </figure>
  )
}

const tooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 6,
  fontSize: 12,
  color: "var(--popover-foreground)",
}

function DataTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {headers.map((header) => (
            <TableHead key={header}>{header}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row[0]}>
            {row.map((cell, index) => (
              <TableCell key={headers[index]}>{cell}</TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
