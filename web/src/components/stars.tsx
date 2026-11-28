import { Star } from "lucide-react"

/** A review's stars, out of five; read out as "2 stars". */
export function Stars({ count }: { count: number }) {
  return (
    <span role="img" aria-label={`${count} stars`} className="inline-flex gap-px">
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          aria-hidden
          className={
            index < count
              ? "size-3.5 fill-foreground stroke-foreground"
              : "size-3.5 fill-none stroke-input"
          }
          strokeWidth={1.75}
        />
      ))}
    </span>
  )
}
