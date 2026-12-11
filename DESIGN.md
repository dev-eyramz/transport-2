# Community Transport Design System

<!-- impeccable:design-schema 1 -->

## World

Transit operations desk: warm off-white work surfaces, deep green and teal route accents, crisp hairlines, compact control geometry, and a single persistent sidebar signature.

## Layout

- Desktop uses a 232px persistent sidebar, contextual header, and one active work panel.
- Mobile uses a fixed bottom navigation bar and stacked controls.
- Signed-out views remain centered in a full-width workspace.
- Tables remain scrollable inside panels and become stacked cards below 720px.

## Color

- Page: warm off-white `#f3f6f5`
- Panel: white `#ffffff`
- Text: deep green-black `#17231f`
- Muted text: `#64736d`
- Primary: configurable teal `#087f72`
- Success: `#2a7656`
- Warning: `#a06a18`
- Danger: `#a33d3d`

## Typography

- Default: system UI with the Atkinson Hyperlegible option in appearance settings.
- Headlines use compact negative tracking and strong weight.
- Body copy remains at 16px by default and scales 80–140% through appearance settings.

## Components

- Cards use hairlines, a 14px radius, and restrained depth.
- Buttons use clear fill/outline hierarchy and no hard offset shadows.
- Inputs use neutral surfaces and a primary-color focus ring.
- Status pills communicate state through text and stable semantic colors.
- The appearance dialog configures theme, accent, font, text size, density, shape, content width, rows per page, and high contrast.

## Navigation

Workspace areas: Overview, Approvals, Dispatch, Finance, Fleet & people, Network, Reports, Settings, and Account. Overview is the default landing panel and links to the areas available to the signed-in role. On mobile, the fixed bottom bar keeps core areas visible and places remaining areas in More.

Review sections open the existing actionable dashboard panels; they are shortcuts, not a separate approvals inbox. Review actions remain in their work areas and preserve the existing server-side permissions and recorder/can-approve distinction.

## Responsive Rules

- Below 980px, the sidebar narrows and dense two-column layouts become one column.
- Below 720px, the sidebar becomes a fixed bottom bar and data tables stack into cards.
- Reduced-motion preferences disable authored transitions and smooth scrolling.
