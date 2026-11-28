import { NavLink, Outlet } from "react-router"

import { Footer } from "@/components/footer"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { setYourName, useYourName } from "@/lib/your-name"

const PAGES = [
  { to: "/", label: "Overview" },
  { to: "/queue", label: "Queue" },
  { to: "/settings", label: "Settings" },
]

/** The midnight-navy bar over every page: the name, the pages, and who is
 *  acting (their name goes on every approval). */
export function Shell() {
  const name = useYourName()
  return (
    <div className="flex min-h-svh flex-col">
      <header className="bg-bar text-bar-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 px-4 md:h-14 md:flex-nowrap md:gap-x-8 md:px-6">
          <span className="py-3 text-[0.9375rem] font-semibold tracking-[-0.01em] md:py-0">
            Review Triage Agent
          </span>
          <label className="ml-auto flex items-center gap-2 py-2 text-sm text-bar-muted md:order-last">
            You are
            <Input
              className="h-8 w-32 border-transparent bg-bar-hover text-bar-foreground placeholder:text-bar-muted focus-visible:border-bar-mark focus-visible:ring-bar-mark/40 md:w-36 dark:bg-bar-hover"
              value={name}
              placeholder="your name"
              onChange={(event) => setYourName(event.target.value)}
            />
          </label>
          <nav className="-mx-3 flex w-full self-stretch md:mx-0 md:w-auto">
            {PAGES.map((page) => (
              <NavLink
                key={page.to}
                to={page.to}
                end={page.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "relative flex items-center px-3 py-2.5 text-sm transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-bar-mark focus-visible:ring-inset md:py-0",
                    "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full",
                    isActive
                      ? "font-medium text-bar-foreground after:bg-bar-mark"
                      : "text-bar-muted hover:bg-bar-hover hover:text-bar-foreground"
                  )
                }
              >
                {page.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-6 md:py-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
