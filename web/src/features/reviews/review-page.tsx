import { ArrowLeft, Banknote, Check, CircleX, PenLine, UserRound } from "lucide-react"
import { useState } from "react"
import { Link, useParams } from "react-router"

import { api } from "@/api/client"
import type { Draft, ReviewAnswer } from "@/api/types"
import { reviewPath, useChange, useReview } from "@/app/queries"
import { CauseSwatch } from "@/components/cause-swatch"
import { LoadError } from "@/components/load-error"
import { Stars } from "@/components/stars"
import { DRAFT_STATUS, LANGUAGE } from "@/components/review-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { causeColour } from "@/lib/causes"
import { causeName, percent, shortDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import { useYourName } from "@/lib/your-name"

/** One review with its reply: draft, edit, approve, refuse or post. The rules
 *  are checked by the agent; this page only shows their results. */
export function ReviewPage() {
  const { store = "", id = "" } = useParams()
  const review = useReview(store, id)
  if (review.error) return <LoadError error={review.error} />
  if (!review.data)
    return (
      <div className="grid gap-4 lg:grid-cols-2" aria-busy="true" aria-label="Loading the review">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    )
  return (
    <section className="space-y-4">
      <Link
        to="/queue"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Queue
      </Link>
      {/* The review on the left, the reply beside it. */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ReviewCard answer={review.data} path={reviewPath(store, id)} />
        {/* A new stored text starts the editor afresh. */}
        <ReplyCard
          key={`${review.data.draft?.id ?? "none"}:${review.data.draft?.text ?? ""}`}
          answer={review.data}
          path={reviewPath(store, id)}
        />
      </div>
    </section>
  )
}

function ReviewCard({ answer, path }: { answer: ReviewAnswer; path: string }) {
  const name = useYourName()
  const { review, label, causes } = answer
  const setCause = useChange((cause: string) =>
    api(`${path}/cause`, { method: "POST", body: { cause, by: name } })
  )
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Stars count={review.stars} />
          <span className="text-[0.8125rem] font-normal text-muted-foreground">
            {shortDate(review.at)} · {review.store === "google_play" ? "Google Play" : "App Store"}
            {review.appVersion && ` · version ${review.appVersion}`}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="max-w-[65ch] text-base leading-relaxed whitespace-pre-wrap">
          {review.text || "(no text)"}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-2 font-medium">
            <CauseSwatch colour={causeColour(causes, label?.cause)} />
            Cause
            <NativeSelect
              value={label?.cause ?? ""}
              disabled={setCause.isPending}
              onChange={(event) => setCause.mutate(event.target.value)}
            >
              {!label?.cause && (
                <NativeSelectOption value="" disabled>
                  {causeName(causes, null)}
                </NativeSelectOption>
              )}
              {causes.map((cause) => (
                <NativeSelectOption key={cause.id} value={cause.id}>
                  {cause.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          {label?.setBy === "person" && (
            <Badge variant="outline">
              <UserRound aria-hidden />
              Set by a person
            </Badge>
          )}
          {label?.language && <Badge variant="secondary">{LANGUAGE[label.language]}</Badge>}
          {label?.moneyInvolved && (
            <Badge variant="money">
              <Banknote aria-hidden />
              Money involved
            </Badge>
          )}
          {label?.setBy === "model" && label.confidence !== undefined && (
            <span className="text-muted-foreground">confidence {percent(label.confidence)}</span>
          )}
        </div>
        {label?.needsPersonReason && (
          <p className="text-sm text-muted-foreground">
            Left for a person: {label.needsPersonReason}.
          </p>
        )}
        {setCause.error && (
          <p role="alert" className="text-sm text-destructive">
            {setCause.error.message}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function ReplyCard({ answer, path }: { answer: ReviewAnswer; path: string }) {
  const name = useYourName()
  const { draft } = answer
  const [text, setText] = useState(draft?.text ?? "")

  const draftWithClaude = useChange(() => api<Draft>(`${path}/draft`, { method: "POST" }))
  const save = useChange(() =>
    api<Draft>(`${path}/reply`, { method: "PUT", body: { text, by: name } })
  )
  const act = useChange((action: "approve" | "refuse" | "post") =>
    api(`/api/drafts/${draft?.id ?? 0}/${action}`, {
      method: "POST",
      body: action === "refuse" ? { by: name, reason: "" } : { by: name },
    })
  )
  const error = draftWithClaude.error ?? save.error ?? act.error
  const busy = draftWithClaude.isPending || save.isPending || act.isPending
  const edited = text !== (draft?.text ?? "")
  const posted = draft?.status === "posted"

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="flex items-center gap-2 text-[0.9375rem] font-semibold">
          Reply
          {draft && (
            <Badge
              variant={posted ? "success" : draft.status === "flagged" ? "destructive" : "outline"}
            >
              {draft.status === "flagged" && draft.writtenBy === "model"
                ? "For a person to write"
                : DRAFT_STATUS[draft.status]}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea
          aria-label="Reply text"
          rows={6}
          className="min-h-36 text-[0.9375rem] leading-relaxed"
          value={text}
          readOnly={posted}
          placeholder="Draft with Claude, or write the reply yourself. It must end with the support channel."
          onChange={(event) => setText(event.target.value)}
        />
        <p
          className={cn(
            "-mt-2 text-right text-xs tabular-nums",
            Array.from(text).length > 350 ? "font-medium text-destructive" : "text-muted-foreground"
          )}
        >
          {Array.from(text).length} / 350 characters
        </p>
        {draft && draft.broken.length > 0 && !edited && (
          <ul
            aria-label="Rules broken"
            className="space-y-1.5 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
          >
            {draft.broken.map((rule) => (
              <li key={rule.rule} className="flex gap-2">
                <CircleX className="mt-0.5 size-4 shrink-0" aria-hidden />
                {rule.detail}
              </li>
            ))}
          </ul>
        )}
        {draft && draft.broken.length === 0 && !edited && !posted && (
          <p className="flex items-center gap-1.5 text-sm font-medium text-success">
            <Check className="size-4" aria-hidden />
            Keeps every rule
          </p>
        )}
        {!name && (
          <p className="text-sm text-muted-foreground">
            Type your name at the top to act on replies.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error.message}
          </p>
        )}
        {!posted && (
          <div className="flex flex-wrap gap-2 border-t pt-4">
            {!draft || (draft.status !== "approved" && !edited) ? (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => draftWithClaude.mutate(undefined)}
              >
                <PenLine aria-hidden />
                {draft ? "Draft again with Claude" : "Draft with Claude"}
              </Button>
            ) : null}
            {edited && (
              <Button disabled={busy || !name} onClick={() => save.mutate(undefined)}>
                Save {draft?.status === "approved" ? "(cancels the approval)" : ""}
              </Button>
            )}
            {draft?.status === "ready" && !edited && (
              <Button disabled={busy || !name} onClick={() => act.mutate("approve")}>
                Approve this text
              </Button>
            )}
            {draft?.status === "approved" && !edited && (
              <Button disabled={busy || !name} onClick={() => act.mutate("post")}>
                Post
              </Button>
            )}
            {draft && draft.status !== "refused" && !edited && (
              <Button variant="ghost" disabled={busy || !name} onClick={() => act.mutate("refuse")}>
                Refuse
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
