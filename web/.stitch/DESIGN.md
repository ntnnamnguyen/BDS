---
name: Hanoi Estate
colors:
  background: '#f2efed'
  surface: '#f2efed'
  surface-dim: '#d9d1c7'
  surface-bright: '#ffffff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#faf9f6'
  surface-container: '#f6f1ea'
  surface-container-high: '#e5e0da'
  surface-container-highest: '#d9d1c7'
  on-background: '#1a1a1a'
  on-surface: '#1a1a1a'
  on-surface-variant: '#67615b'
  inverse-surface: '#1c1b1a'
  inverse-on-surface: '#f2efed'
  outline: '#d1cdc7'
  outline-variant: '#b8a99a'
  primary: '#745b40'
  on-primary: '#f2efed'
  primary-container: '#f6f1ea'
  on-primary-container: '#1a1a1a'
  inverse-primary: '#b29676'
  secondary: '#1a1a1a'
  on-secondary: '#ffffff'
  secondary-container: '#d9d1c7'
  on-secondary-container: '#1a1a1a'
  tertiary: '#67615b'
  on-tertiary: '#ffffff'
  error: '#9f1239'
  on-error: '#ffffff'
  surface-tint: '#745b40'
  surface-variant: '#d9d1c7'
typography:
  display-lg:
    fontFamily: Cormorant Garamond
    fontSize: 72px
    fontWeight: '400'
    lineHeight: 79px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Cormorant Garamond
    fontSize: 48px
    fontWeight: '400'
    lineHeight: 54px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Cormorant Garamond
    fontSize: 30px
    fontWeight: '400'
    lineHeight: 38px
  title-md:
    fontFamily: Cormorant Garamond
    fontSize: 24px
    fontWeight: '400'
    lineHeight: 32px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
  label-md:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.16em
---
# Design System: Hanoi Estate

## 1. Visual Theme & Atmosphere

Hanoi Estate embodies a **Quiet Luxury Architectural & Data Advisory** aesthetic tailored for high-net-worth Hanoi real estate evaluation. The overarching mood is calm, analytical, and restrained — replacing aggressive brokerage banners with warm alabaster-sand whitespace (`#F2EFED`), sharp architectural framing, and a disciplined balance between literary serif headings and crisp tabular UI typography.

Design decisions consistently prioritize **trust, evidence, and scannability** ("risk and legal milestones before projected yield"). Every surface feels deliberate and editorial: hairline 1px mineral borders, muted earth and bronze highlights, full-color crisp architectural photography, and generous breathing room between analytical sections so investors can audit 6 legal milestones, payment jump stress-tests, and risk disclaimers without visual fatigue.

## 2. Color Palette & Roles

### Primary Foundation
- **Warm Sand Alabaster (`#F2EFED`)**: Global page background and primary editorial canvas across public routes (`/`, `/projects`, `/analysis`, `/expert-insights`, `/contact`).
- **Crisp Porcelain White (`#FFFFFF`) & Soft Parchment (`#FAF9F6`)**: Elevated container surfaces for analytical workbenches, 6-milestone legal dossiers, pricing tables, and consultation forms.
- **Darkened Limestone Taupe (`#D9D1C7`)**: Muted structural accents, inactive media frames, and subtle pill foundations.
- **Warm Obsidian Charcoal (`#1C1B1A` / `#1A1A1A`)**: Footer foundation and secondary dark accent cards with warm champagne accent text (`#C7AA88`).

### Accent & Interactive
- **Antique Bronze (`#745B40`)**: Primary brand accent used for active navigation underlines, active project detail tabs, financial key metrics, and interactive focus rings.
- **Ebony Ink (`#1A1A1A`)**: High-authority solid CTA buttons, active filter pills, and primary borders (`hover` transitions cleanly to `#745B40`).

### Typography & Text Hierarchy
- **Ebony Ink (`#1A1A1A`)**: Headlines, project titles, verified metric figures, and primary body focus.
- **Weathered Slate Stone (`#67615B`)**: Supporting narrative prose, field metadata, timestamps, and secondary descriptions (calibrated for readable contrast on `#F2EFED`).

### Functional States
- **Verified Legal Emerald (`#065F46` text on `#ECFDF5`)**: Verified legal milestones and completed audit indicators.
- **Pending Amber (`#92400E` text on `#FFFBEB`)**: Pending legal inspections, staging/mock notices, and completeness alerts.
- **Risk Rose (`#9F1239`)**: Analytical cautions, risk notes, and destructive error states.

## 3. Typography Rules

### Hierarchy & Weights
- **Display & Headings (`Cormorant Garamond`, Vietnamese + Latin subsets)**: Weights `300`, `400`, `500`, `600`, `700`. Used for `<h1>` hero headlines (`48px–72px`), `<h2>` section headings (`30px–48px`), `<h3>` project titles (`24px`), and emphasized KPI numbers.
- **Body, Controls & Data (`Inter`, Vietnamese + Latin subsets)**: Weights `400`, `500`, `600`. Used for analytical paragraphs (`14px–16px`), comparison tables, calculator inputs, and uppercase micro-labels.

### Spacing Principles
- Editorial body copy enforces generous line-height (`1.6–1.75`) and constrained measure (`max-w-md` to `max-w-3xl`).
- Uppercase metadata and micro-badges maintain a minimum readable size of `11px` (`text-[11px]` / `text-xs`) with controlled letter-spacing (`0.14em` to `0.22em`), reserving wider tracking (`0.28em`) strictly for short decorative eyebrow labels.

## 4. Component Stylings

### Buttons
- Sharp architectural edges (`border-radius: 0.15rem` / `0–2px`).
- Primary buttons: Solid `#1A1A1A` background with `#FFFFFF` uppercase `11px–12px` semibold labels, transitioning cleanly to `#745B40` on hover.
- Secondary / outline buttons: `1px solid #1A1A1A` or `#D1CDC7` hairline border with transparent or `#FFFFFF` fill.

### Cards & Domain Containers
- **Project Cards**: Crisp `4:3` full-color architectural image with top-left status tag, top-right `+ So sánh` toggle pill, followed below by uppercase location (`11px`), Cormorant Serif project title, price range (`14px`), and bordered legal/yield badges (`5/6 mốc pháp lý`, `Yield: ...`).
- **6-Milestone Legal Dossier**: Framed white container with overall verification progress bar, followed by a 2-column ordered grid of milestone cards displaying milestone index (`Mốc 01`), status pill, official document number, issuance date, and document verification link.
- **Financial Lab Workbench**: 12-column split (`lg:col-span-5` parameter controls + `lg:col-span-7` stress-test payment jump summary & 3-option comparison table inside `overflow-x-auto` with `min-w-0` grid guards).

### Navigation
- Single-row sticky top bar (`80px` height, translucent `#F2EFED` with backdrop blur): left `HANOI ESTATE` serif wordmark, 4 centered links (`Dự án`, `Phân tích dòng tiền`, `Góc nhìn chuyên gia`, `Phương pháp`), and 1 right underlined CTA (`Kết nối riêng tư`).
- Mobile `< 1024px` collapses nav into a sharp bordered hamburger drawer plus a sticky bottom CTA bar (`Tính dòng tiền` + `Kết nối riêng tư`) on project detail views.

### Inputs & Forms
- Minimal underline fields (`border-0 border-b border-[#D1CDC7]`) or clean crisp 1px bordered inputs (`h-10` to `h-12`) with zero heavy glow and `#745B40` bronze bottom focus indicator.
- Clickable topic chips precede consultation inputs on `/contact` for one-tap intent selection.

## 5. Layout Principles

### Grid & Structure
- Max container width: `1280px` (`max-w-7xl` / `container mx-auto`) with `24px` (`px-6`) edge padding.
- Public catalog uses 1 / 2 / 3 responsive columns (`gap-x-12 gap-y-16`); project detail uses `8/12` analytical narrative + `4/12` sticky consultation sidebar (`top-32`).

### Whitespace Strategy
- Major editorial bands separate cleanly via `py-20` to `py-32` vertical rhythm and hairline `1px` `luxury-taupe/30` horizontal rules instead of heavy card shadows.

### Responsive Behavior & Touch
- Mobile-first breakpoints collapse multi-column grids to single column with `min-w-0` on grid children so tables scroll strictly inside their own container (`overflow-x-auto`) without viewport overflow at `390px`.
- Interactive mobile targets enforce `40px–44px` minimum height (`h-10` / `h-11`).

## 6. Design System Notes for Stitch Generation

### Language to Use
Describe layouts in Vietnamese or architectural editorial English emphasizing *"Quiet Luxury warm alabaster sand background (`#F2EFED`), hairline borders, Cormorant Garamond serif headings paired with Inter tabular text, sharp rectilinear corners, transparent due-diligence metrics, and zero flashy brokerage clutter."*

### Color References
- Page Canvas: **Warm Alabaster Sand** (`#F2EFED`)
- Elevated Cards: **Porcelain White** (`#FFFFFF`) & **Soft Parchment** (`#FAF9F6`)
- Authority Ink & Primary CTAs: **Ebony Ink** (`#1A1A1A`)
- Accent & Active States: **Antique Bronze** (`#745B40`)
- Secondary Text: **Weathered Slate Stone** (`#67615B`)
- Hairline Dividers: **Warm Limestone Border** (`#D1CDC7`)

### Incremental Iteration
- Keep the 6 legal milestones, "Not suitable for" disclaimer box, Financial Lab stress-test comparison, and Watchlist no-sales-call widget visible and scannable in every iteration.
- Preserve the single unified "Kết nối riêng tư" CTA in navigation without duplicating "Liên hệ".
