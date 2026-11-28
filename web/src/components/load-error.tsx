import { CircleAlert } from "lucide-react"

export function LoadError({ error }: { error: Error }) {
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>Couldn't load this: {error.message}</span>
    </p>
  )
}
