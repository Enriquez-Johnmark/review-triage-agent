import { ArrowLeft } from "lucide-react"
import { Link, useSearchParams } from "react-router"

import { useOverview, useReviews } from "@/app/queries"
import { LoadError } from "@/components/load-error"
import { CauseSwatch } from "@/components/cause-swatch"
import { ReviewTable, TableSkeleton } from "@/components/review-table"
import { causeColour } from "@/lib/causes"
import { causeName, weekLabel } from "@/lib/format"

/** The reviews behind a number on the overview: by cause, week or version. */
export function ReviewsPage() {
  const [params] = useSearchParams()
  const reviews = useReviews(params.toString())
  const causes = useOverview().data?.causes ?? []
  const cause = params.get("cause")
  const week = params.get("week")
  const version = params.get("version")
  const waiting = params.get("waiting")
  const title = [
    waiting === "needs_person" && "waiting for a person",
    waiting === "unsorted" && "not sorted yet",
    cause && causeName(causes, cause),
    week && `week of ${weekLabel(week)}`,
    version && `version ${version}`,
  ]
    .filter(Boolean)
    .join(", ")
  if (reviews.error) return <LoadError error={reviews.error} />
  return (
    <section className="space-y-5">
      <div className="space-y-1.5">
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Overview
        </Link>
        <h1 className="flex items-start gap-2 text-[1.375rem] leading-tight font-semibold tracking-[-0.015em]">
          {cause && (
            <CauseSwatch colour={causeColour(causes, cause)} className="mt-[0.4em] size-3" />
          )}
          <span>Reviews{title && `: ${title}`}</span>
        </h1>
        {reviews.data && (
          <p className="text-sm text-muted-foreground">
            {reviews.data.length === 1 ? "1 review" : `${String(reviews.data.length)} reviews`}
          </p>
        )}
      </div>
      {reviews.data ? <ReviewTable entries={reviews.data} causes={causes} /> : <TableSkeleton />}
    </section>
  )
}
