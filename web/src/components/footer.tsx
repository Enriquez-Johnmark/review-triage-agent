/** Said on every page (G1). */
export const NOT_AFFILIATED = "Uses public app-store reviews. Not affiliated with any app's maker."

export function Footer() {
  return (
    <footer className="border-t">
      <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-muted-foreground md:px-6">
        {NOT_AFFILIATED}
      </p>
    </footer>
  )
}
