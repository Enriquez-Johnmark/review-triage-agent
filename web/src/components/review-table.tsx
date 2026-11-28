import { Banknote, CircleDashed } from "lucide-react"
import { Link } from "react-router"

import type { CauseName, ReviewEntry } from "@/api/types"
import { CauseSwatch } from "@/components/cause-swatch"
import { Stars } from "@/components/stars"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { causeColour } from "@/lib/causes"
import { causeName, percent, shortDate } from "@/lib/format"
import { cn } from "@/lib/utils"

export const LANGUAGE: Record<string, string> = {
  english: "English",
  tagalog: "Tagalog",
  taglish: "Taglish",
}

export const DRAFT_STATUS: Record<string, string> = {
  ready: "Draft ready",
  flagged: "Breaks a rule",
  approved: "Approved",
  refused: "Refused",
  posted: "Posted",
}

/** Reviews in a table, each linking to its own page. */
export function ReviewTable({
  entries,
  causes,
}: {
  entries: readonly ReviewEntry[]
  causes: readonly CauseName[]
}) {
  if (entries.length === 0)
    return (
      <p className="rounded-xl bg-card px-4 py-8 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
        No reviews here.
      </p>
    )
  return (
    <>
      {/* On a phone: one card per review. */}
      <ul className="space-y-2 md:hidden">
        {entries.map((entry) => (
          <li
            key={`${entry.review.store}:${entry.review.storeReviewId}`}
            className="rounded-xl bg-card p-3 ring-1 ring-foreground/10"
          >
            <div className="flex items-center justify-between text-[0.8125rem] text-muted-foreground">
              <Stars count={entry.review.stars} />
              <span>{shortDate(entry.review.at)}</span>
            </div>
            <Link className="my-2 line-clamp-3 block hover:underline" to={reviewLink(entry)}>
              {entry.review.text || "(no text)"}
            </Link>
            <Labels entry={entry} causes={causes} />
            <p className={cn("mt-2 text-xs", replyTone(entry))}>
              {replyStatus(entry, "No reply yet")}
            </p>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10 md:block">
        <Table>
          <TableHeader className="bg-muted/60">
            <TableRow className="hover:bg-transparent">
              <TableHead className="h-9 pl-4 text-xs text-muted-foreground">Date</TableHead>
              <TableHead className="h-9 text-xs text-muted-foreground">Stars</TableHead>
              <TableHead className="h-9 w-1/2 text-xs text-muted-foreground">Review</TableHead>
              <TableHead className="h-9 min-w-56 text-xs text-muted-foreground">Cause</TableHead>
              <TableHead className="h-9 pr-4 text-xs text-muted-foreground">Reply</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map(({ review, label, draftStatus }) => (
              <TableRow key={`${review.store}:${review.storeReviewId}`} className="align-top">
                <TableCell className="py-2.5 pl-4 whitespace-nowrap text-muted-foreground">
                  {shortDate(review.at)}
                </TableCell>
                <TableCell className="py-2.5 whitespace-nowrap">
                  <Stars count={review.stars} />
                </TableCell>
                <TableCell className="max-w-0 py-2.5 whitespace-normal">
                  <Link
                    className="line-clamp-2 font-medium hover:underline"
                    to={reviewLink({ review })}
                  >
                    {review.text || "(no text)"}
                  </Link>
                </TableCell>
                <TableCell className="py-2.5">
                  <Labels entry={{ review, label, draftStatus }} causes={causes} />
                </TableCell>
                <TableCell
                  className={cn(
                    "py-2.5 pr-4 whitespace-nowrap",
                    replyTone({ review, draftStatus })
                  )}
                >
                  {replyStatus({ review, draftStatus })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  )
}

const reviewLink = ({ review }: Pick<ReviewEntry, "review">) =>
  `/reviews/${review.store}/${encodeURIComponent(review.storeReviewId)}`

const replyStatus = (
  { review, draftStatus }: Pick<ReviewEntry, "review" | "draftStatus">,
  none = "—"
) => (draftStatus ? DRAFT_STATUS[draftStatus] : review.companyReplied ? "Answered" : none)

const replyTone = ({ review, draftStatus }: Pick<ReviewEntry, "review" | "draftStatus">) =>
  draftStatus === "posted" || (!draftStatus && review.companyReplied)
    ? "text-success"
    : draftStatus === "flagged"
      ? "text-destructive"
      : draftStatus
        ? "text-foreground"
        : "text-muted-foreground"

/** A review's cause on its own line, then its money flag, language and the
 *  model's confidence, quieter, so a row reads cause first. */
function Labels({
  entry: { label },
  causes,
}: {
  entry: ReviewEntry
  causes: readonly CauseName[]
}) {
  const details = [
    label?.language ? LANGUAGE[label.language] : undefined,
    label?.confidence !== undefined && label.setBy === "model"
      ? `${percent(label.confidence)} confident`
      : undefined,
  ].filter(Boolean)
  return (
    <div className="flex flex-col items-start gap-1">
      {label?.cause ? (
        <Badge variant="secondary">
          <CauseSwatch colour={causeColour(causes, label.cause)} className="size-2" />
          {causeName(causes, label.cause)}
        </Badge>
      ) : (
        <Badge variant="warning">
          <CircleDashed aria-hidden />
          {label ? causeName(causes, label.cause) : "Not sorted yet"}
        </Badge>
      )}
      {label?.moneyInvolved || details.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {label?.moneyInvolved && (
            <Badge variant="money">
              <Banknote aria-hidden />
              Money
            </Badge>
          )}
          <span>{details.join(" · ")}</span>
        </div>
      ) : null}
    </div>
  )
}

/** What a list of reviews looks like while it loads. */
export function TableSkeleton() {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Loading reviews">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-14 w-full rounded-lg" />
      ))}
    </div>
  )
}
