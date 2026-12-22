# AgentForge main page

The main page is a single full-viewport hero. It is a dark product stage: a near-black canvas, a cool grid glow behind a portrait, and chartreuse used only for the brand mark, primary actions, and the live theme color.

## Canvas

The page background is `#090A0C`. Text is white. Selected text uses the accent on the same near-black ink.

A 16:9 stage sits behind the content and stays centered. Two soft cyan-teal radial glows sit behind the portrait. A hairline grid in `rgba(168, 210, 216, 0.085)` fades out with a radial mask, so the lines are visible around the portrait and disappear toward the edges.

## Accent

The default accent is `#E1FF4E`. Text and icons that sit on that fill use `#0A0B0D`.

The Customize Agent card can change `--accent`, `--accent-rgb`, `--accent-ink`, and `--accent-slider` on the document. Those variables recolor buttons, focus rings, the color swatch, and the slider. They do not recolor the portrait.

When the custom theme is off, the accent falls back to the neutral `#E5E7EB`.

## Type

| Role | Family | Use |
| --- | --- | --- |
| Display | Archivo, width 89, weight 700 | The four-line headline |
| UI | DM Sans | Navigation, buttons, cards, body |
| Mono | JetBrains Mono | Theme hex and the embed snippet |

The headline is uppercase, white, and tightly stacked (`line-height: 0.97`, slight negative tracking):

```
BUILD &
DEPLOY
YOUR AI
AGENTS
```

## Layout

On large screens the page is one row inside a centered container (about 84.5% of the viewport, capped at 1620px):

- Left: headline, then Create Your Agent and Watch Demo.
- Center: `public/images/agent.png`, faded into the canvas with a radial mask.
- Right: Customize Agent and Deploy to Website.

Below the large breakpoint the same pieces stack: navbar, headline and actions, portrait, then the cards. The portrait frame is at most 340px wide.

The navbar is a glass bar: the wordmark from `public/images/logo.svg` on the left, centered links (Features, Agents, Integrations, Pricing, Docs), and Sign In plus Get Started on the right. On small screens the links and auth actions move into a menu.

## Surfaces

Glass panels (navbar and both cards) use `rgba(18, 21, 26, 0.92)`, a `#2C313A` border, and a 12px backdrop blur. Corners are 14px on the navbar and 10px on the cards.

Fields inside Customize Agent are `#20242B` with a `#323742` border and `#E6E9EF` text. Focus shifts the border toward the current accent.

Secondary buttons (Watch Demo, Sign In) are dark fills with a `#353B45` border. Primary buttons (Create Your Agent, Get Started) are solid accent with near-black text, a slight brightness lift on hover, and a soft accent glow.

## Motion

Primary buttons ease over 150ms. Modals enter with a short fade and a 8px rise. The theme slider thumb scales slightly on hover. Reduced-motion preferences turn those transitions and the modal animation off.
