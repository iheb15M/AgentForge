/** Dark page backdrop with glow and grid. */
import type { ReactNode } from "react"

/** Draw the shared page backdrop. */
export function HeroBackdrop({ children }: { children?: ReactNode }) {
  return (
    <>
      <div className="hero-stage-backdrop hidden lg:block" aria-hidden={children ? undefined : true}>
        <div aria-hidden="true" className="hero-glow" />
        <div aria-hidden="true" className="hero-grid" />
        {children}
      </div>
      <div aria-hidden="true" className="hero-stage-backdrop block opacity-80 lg:hidden">
        <div className="hero-glow" />
        <div className="hero-grid" />
      </div>
    </>
  )
}
