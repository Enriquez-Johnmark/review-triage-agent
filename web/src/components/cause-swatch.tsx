/** The small square that carries a cause's colour beside its name: the same
 *  colour as its band on the chart. The name, never the colour alone, says
 *  which cause it is. */
export function CauseSwatch({
  colour,
  className = "size-2.5",
}: {
  colour: string
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 rounded-[2px] ${className}`}
      style={{ background: colour }}
    />
  )
}
