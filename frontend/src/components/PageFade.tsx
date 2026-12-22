/** Fade page content when the route changes. */
import type { ReactNode } from "react"
import { useLocation } from "react-router"
import FadeContent from "./FadeContent"

/** Replay the fade when the path changes. */
export function PageFade({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()

  return (
    <FadeContent key={pathname} trigger="mount" className="min-h-screen">
      {children}
    </FadeContent>
  )
}
