# Design

Three pages: sign up, sign in, and the application page. They share one look, written down here so a new page does not have to guess.

## Principles

- **Black, and only black.** The page background is pure black (`#000`). There is no light theme and no theme switch.
- **Quiet.** One typeface, one accent (white), no gradients, no shadows. Depth comes from a 1px border.
- **The form is the page.** Nothing competes with the task: a title, the fields, one primary button, one link.
- **Never colour alone.** An error has text and an icon, a met password rule has a tick and a spoken state.

## Colour

Colours are CSS variables in `apps/web/src/styles.css`, in the names shadcn/ui expects. Components use the token, never a raw colour.

| Token                          | Value                        | Use                              | Contrast on black |
| ------------------------------ | ---------------------------- | -------------------------------- | ----------------- |
| `background`, `card`           | `oklch(0 0 0)`               | Page and card surface            |                   |
| `foreground`                   | `oklch(0.985 0 0)`           | Text                             | 20:1              |
| `muted-foreground`             | `oklch(0.72 0 0)`            | Descriptions, hints, unmet rules | 8:1               |
| `primary`                      | `oklch(0.985 0 0)`           | Primary button, with black text  | 20:1              |
| `secondary`, `muted`, `accent` | `oklch(0.205 0 0)`           | Hover and pressed surfaces       |                   |
| `destructive`                  | `oklch(0.704 0.191 22.216)`  | Error text and invalid borders   | 7:1               |
| `success`                      | `oklch(0.792 0.209 151.711)` | A met password rule              | 11:1              |
| `border`                       | white at 14%                 | Card and separator lines         |                   |
| `input`                        | white at 18%                 | Field borders                    |                   |
| `ring`                         | `oklch(0.87 0 0)`            | Focus ring                       |                   |

All text meets WCAG AA (4.5:1) on black, and most of it meets AAA.

## Type

- **Geist** (variable, self-hosted through `@fontsource-variable/geist`), with the system sans-serif as the fallback.
- Page title: 20px, weight 600, tight tracking. Body and fields: 14px. Hints and errors: 14px in their colour.
- The welcome line on the application page is the only large text: 30px, weight 600.

## Layout

- One centred column, at most 384px wide, with 24px of page padding, so it fits a 360px phone without scrolling sideways.
- Spacing steps of 4px. 24px between form sections, 8px between a label and its field.
- Corners: 10px on cards, 8px on fields and buttons.

## Components

Built from shadcn/ui (`radix-nova` style) in `apps/web/src/components/ui`: `Card`, `Field`, `Input`, `Button`, `Alert`, `Spinner`.

- **Field**: a label above the input, then a hint or an error below it. The error replaces nothing: it appears under the field and is announced.
- **Password field**: has a show or hide button inside it, at the end.
- **Password checklist**: the four rules, each with a circle that becomes a tick when the rule is met.
- **Primary button**: full width, white with black text. One per page.
- **Form alert**: above the fields, for a failure that belongs to no field (wrong credentials, too many attempts, no connection).

## States

| State      | Look                                                                                                      |
| ---------- | --------------------------------------------------------------------------------------------------------- |
| Hover      | Primary button dims to 80%. Links underline.                                                              |
| Focus      | 3px ring in `ring` at 50%, on every interactive element, for keyboard focus only.                         |
| Invalid    | `destructive` border and ring on the field, error text below, `aria-invalid` set.                         |
| Submitting | The button shows a spinner and a verb in progress ("Signing in…") and ignores clicks. Fields stay filled. |
| Disabled   | 50% opacity, no pointer events.                                                                           |

## Words

- Sentence case everywhere. Buttons say what they do: "Create account", "Sign in", "Sign out".
- Errors say what to do next, not what went wrong inside: "Use at least 8 characters", "Invalid email or password".
- The vocabulary is the one in `GLOSSARY.md`: sign up, sign in, sign out. Never "log in" or "register".

## Motion

Colour and opacity transitions of 150ms. Nothing moves, so there is nothing to turn off for reduced motion beyond the spinner, which stops.
