# Personal Website (alihilal24.github.io)

This is a personal project where I develop my personal website. It is responsive across desktop, tablet, and mobile.

Link: [Click here to visit](https://alihilal24.github.io/)

Website Status: ```Active```

## Structure
- `index.html` — page markup
- `css/styles.css` — all styling; tokens up top, breakpoints at 900px (tablet) and 720px (mobile)
- `js/scripts.js` — FLIP intro transition, nav auto-hide, mobile menu, active-section highlighting, auto-growing textarea
- `assets/` — favicon, images, and `Ali-Hilal-Resume.pdf` (served by the nav download button)

## Local preview

```bash
python3 -m http.server 4173
```

Then open http://localhost:4173.

## Notes
- **The intro is a FLIP shared-element transition, not a splash screen.** There is only one "Ali Hilal" on the page — the masthead `<h1>`. On load it is measured in its natural position, transformed to the centre of the viewport over a full-bleed veil, typed into character by character, then released so it glides back into place while the rest of the site fades in around it. Because no second element is involved there is nothing to hand off and no cross-fade, which is what makes the landing read as continuous. Only `transform` and `opacity` animate, so nothing re-lays-out mid-flight.
- The heading text lives in the markup, so it still renders for search engines and with JavaScript unavailable.
- The intro is skippable with any key or pointer press, is skipped entirely under `prefers-reduced-motion`, and every rule that shows the veil is gated on a class on `<html>` — so the failsafe timer in `<head>` is guaranteed to reveal the page even if `scripts.js` never loads or stalls partway through.
- The navbar is transparent at the top so the hero glow runs behind it unbroken, and takes a blurred translucent panel once scrolled (solid while the mobile menu is open, so bar and dropdown read as one surface).
- Motion and depth: a warm glow clipped to the hero, a faint page-wide grain, a scroll progress bar, numbered section heads, timeline dots on experience roles, card hover lift, and scroll-triggered reveals. All of it is disabled under `prefers-reduced-motion`.
- The scroll reveal hides content until it scrolls in, so it is gated on a `reveal-ready` class that `initReveal()` adds as its first act — **not** on `js`, which only means scripting is enabled. If `scripts.js` never loads or throws, nothing is hidden. A second failsafe reveals everything if the observer never delivers.
- The Projects section is text-only cards. The earlier screenshot-plus-hover-reveal layout was removed along with its CSS when the project list changed, so nothing is left behind unused.
- Content (experience, projects, skills, bio) tracks the master resume as of 2026-12-01, held to the same rules as a tailored resume: no kill-list claims, no volume metrics (commits, LOC, file/test/migration counts), architect/owner/operator framing on Hilal Coffee, EERA, and Atlas, and the business never named alongside EERA. `assets/Ali-Hilal-Resume.pdf` is the December 2026 one-page cut; the "4 years" in the hero matches it.
- `assets/ali-hilal.jpg` is the About portrait: a 640x800 crop (4:5) of the original photo, rendered at 240px (220px on mobile).

## Not-My-Code References:
- [Font Awesome](https://fontawesome.com/) — icon artwork, now inlined as SVG rather than loaded at runtime
- [Form Submit](https://formsubmit.co/)

## Colors — "Ink and ember"

Dark, warm, low-key confident. Raw values are declared once at the top of
`css/styles.css` and everything else refers to the semantic tokens, so
swapping the palette is a single-block edit.

| Token | Hex | Role |
|---|---|---|
| `--ink` | `#14110F` | Page background |
| `--ink-raised` | `#221D19` | Cards, nav menu, selected tab |
| `--paper` | `#F4EDE4` | Headings and high-emphasis text |
| `--stone` | `#9C9186` | Body copy, nav links, icons |
| `--ember` | `#C9683C` | Accent: primary button, links, focus rings, active nav |
| `--ember-bright` | `#D97D4E` | Hover accent, and accent text on raised surfaces |
| `--border` | `#362E28` | Hairlines and outlines (derived) |

Measured contrast against `--ink` / `--ink-raised`: paper 16.2:1 / 14.4:1,
stone 6.1:1 / 5.4:1, ember 5.0:1 / **4.4:1**, ember-bright 6.3:1 / 5.6:1,
ink-on-ember 5.0:1.

The one pairing that fails AA is ember as *text* on the raised surface (4.4:1,
under the 4.5:1 floor), so accent text on a raised surface uses
`--accent-on-raised` (ember-bright) instead. Ember on raised is still fine for
borders and focus rings, where the non-text threshold is 3:1.
