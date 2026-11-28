import { useState } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import type { CauseName, VersionPoint, WeekBar } from "@/api/types"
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

export function CausesByWeekChart({ bars, causes }: { bars: WeekBar[]; causes: CauseName[] }) {
  const [asTable, setAsTable] = useState(false)
  const { shown, folded, rows } = foldCauses(bars, causes)
  const series = [
    ...shown.map((cause) => ({
      key: cause.id,
      name: causeName(causes, cause.id),
      colour: cause.colour,
    })),
    ...(folded ? [{ key: FOLDED, name: "Other causes", colour: "var(--cause-other)" }] : []),
  ]
  return (
    <figure className="space-y-2">
      <figcaption className="flex items-center justify-between">
        <span className="font-medium">Causes by week</span>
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
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="week" tick={axis} tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={tooltipStyle} />
            <Legend
              wrapperStyle={{ fontSize: 12 }}
              formatter={(name: string) => <span className="text-foreground">{name}</span>}
            />
            {series.map((s, index) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.name}
                stackId="causes"
                fill={s.colour}
                stroke="var(--card)"
                strokeWidth={2}
                maxBarSize={36}
                radius={index === series.length - 1 ? [4, 4, 0, 0] : 0}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
    </figure>
  )
}

export function CrashShareChart({ points }: { points: VersionPoint[] }) {
  const [asTable, setAsTable] = useState(false)
  const rows = points.map((point) => ({ ...point, percent: Math.round(point.share * 100) }))
  return (
    <figure className="space-y-2">
      <figcaption className="flex items-center justify-between">
        <span className="font-medium">Share of crash reviews by app version</span>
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
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={rows} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="version"
              tick={axis}
              tickLine={false}
              axisLine={false}
              padding={{ left: 24, right: 24 }}
            />
            <YAxis domain={[0, 100]} unit="%" tick={axis} tickLine={false} axisLine={false} />
            <Tooltip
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
  borderRadius: 8,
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
