# Case studies: Figma handoff (desktop and mobile)

Existing Figma reference: https://www.figma.com/design/iRpOoAdvd5nJH93ks6moht/Untitled?node-id=2001-6

## Design source of truth
Use the established dark case-study tokens and typography in DESIGN.md. Keep the light homepage / Through the Lens presentation unchanged.

## Create two reusable component frames

- **Desktop**: 1440 × 900 viewport, 1160px maximum content width, 48px outer margins. Components: back-to-work link, status and role eyebrow, heading, summary, stack chips, contextual actions, 16:9 cover, Problem / Approach / Built / Outcome rows, previous/next project cards, return-to-work link. Use Auto Layout for the responsive sections.
- **Mobile**: 390 × 844 viewport, 20px gutters. Stack content and four rows, allow title to wrap, keep action targets at least 44px, convert project navigation to a single column. Use the cover's natural aspect ratio without cropping.
- Include component variants for **independent concept**, **work in progress**, and **illustrative cover**. For concept studies, the disclaimer is visible and cannot be removed accidentally.
- Use text and screenshot instances from the six project records in `content/site.ts`; do not invent metrics, employers, clients, or tool stacks.
- Existing assets include `public/projects/`, but BPR AD QR Rebuild has no confirmed screenshot: use a visually neutral placeholder labeled as illustrative until an approved image exists.
- Prototype video links for Dokter Property and Bhinneka belong in contextual actions; repos only appear when legitimately public.
- Figma prototypes: back to work, previous and next, project-to-project, and both locales as a documented navigation state.

## Acceptance checklist

- [ ] Desktop reusable component and six instances
- [ ] Mobile reusable component and six instances
- [ ] Prototype navigation in Figma
- [ ] Confirm source screenshots and exact stack for each project
- [ ] Inspect 390px and 1440px screenshots after application build

Note: This is a handoff specification. Figma itself has not been edited through GitHub.
