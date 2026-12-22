/** Opening logo animation. */
import { useRef, useState } from "react"
import gsap from "gsap"
import { useGSAP } from "@gsap/react"
import logo from "../assets/images/logo.svg?raw"

gsap.registerPlugin(useGSAP)

const LOGO_COLOR = "#dbe24c"

/** Draw the logo, then hide the loader. */
export function LogoLoader() {
  const rootRef = useRef<HTMLDivElement>(null)
  const [done, setDone] = useState(false)

  useGSAP(() => {
    const root = rootRef.current
    const host = root?.querySelector<HTMLElement>("[data-logo]")
    if (!root || !host) return

    let revertMedia: (() => void) | undefined

    const play = (shapes: SVGGeometryElement[]) => {
      const media = gsap.matchMedia()

      media.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(shapes, { fill: LOGO_COLOR, stroke: "none" })
        gsap.to(root, {
          autoAlpha: 0,
          duration: 0.25,
          delay: 0.35,
          onComplete: () => setDone(true),
        })
      })

      media.add("(prefers-reduced-motion: no-preference)", () => {
        const ordered = [...shapes].sort((a, b) => a.getBBox().x - b.getBBox().x)
        ordered.forEach((shape) => {
          const length = shape.getTotalLength()
          gsap.set(shape, {
            fill: "none",
            stroke: LOGO_COLOR,
            strokeWidth: 1,
            strokeLinecap: "round",
            strokeLinejoin: "round",
            strokeDasharray: length,
            strokeDashoffset: length,
          })
        })

        const timeline = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          onComplete: () => setDone(true),
        })
        timeline.to(ordered, {
          strokeDashoffset: 0,
          duration: 1.15,
          stagger: 0.07,
        })
        timeline.to(
          ordered,
          {
            fill: LOGO_COLOR,
            duration: 0.45,
            stagger: 0.04,
            ease: "power1.out",
          },
          "-=0.2",
        )
        timeline.to(root, { autoAlpha: 0, duration: 0.4, ease: "power1.inOut" }, "+=0.12")
      })

      return () => media.revert()
    }

    host.innerHTML = logo
    const svg = host.querySelector("svg")
    if (!svg) {
      setDone(true)
      return
    }
    svg.querySelector("style")?.remove()
    svg.removeAttribute("width")
    svg.removeAttribute("height")
    svg.setAttribute("class", "h-auto w-full")
    svg.setAttribute("role", "img")
    svg.setAttribute("aria-label", "AgentForge")
    const shapes = [...svg.querySelectorAll("path, polygon")] as SVGGeometryElement[]
    revertMedia = play(shapes)

    return () => {
      revertMedia?.()
    }
  }, { scope: rootRef })

  if (done) return null

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090A0C]"
      role="status"
      aria-live="polite"
      aria-label="Loading AgentForge"
    >
      <div data-logo className="w-[min(72vw,440px)]" />
    </div>
  )
}
