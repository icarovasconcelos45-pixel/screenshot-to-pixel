<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Linting

The `lint` script runs Oxlint with the rules in `oxlint.config.ts`.
Run it after changing code and fix each finding in the code: do not disable a
rule, add an ignore or add a cast. Fix type errors first.

Common findings:

- Unhandled promise: `await` it, return it or give it a `.catch()`. Use `void`
  only when a failure needs no handling.
- `as` cast: check the value instead.
- `sort()` or `reverse()`: use `toSorted()` or `toReversed()`.
- Impure render: read the clock, random values and refs in an effect or a
  handler.
- Component defined inside a component: move it to module level.
- File over 600 lines: move a component, hook or helper into its own file.

## SolarFlow architecture
- Keep the CRM demonstration in a shared React provider above the route outlet, so lead, chat, kit and calendar changes remain consistent across pages without pretending demo roles authorize database access.
- Keep commercial database data tenant-protected with server-verified membership and separate roles; demo buttons must never grant database privileges.
- Dynamically load Leaflet inside effects and isolate the map behind ClientOnly, because server rendering cannot evaluate browser-only map APIs.
- Keep solar calculation and pricing helpers in the shared domain module and cover concrete rules with focused tests.
- Keep proposal appearance in the document schema and derive both the editor theme and PDF output from it, so templates carry a company's visual identity without duplicating settings.

- Keep the roof assembly domain in browser-safe metric helpers and persist private layouts through owner-scoped Lovable Cloud rows; demo lead keys are labels, not database permissions. Why: saved designs must remain private without granting demo CRM roles real access.
- The schematic roof viewer is built on three.js with the `3d-game` skill; read it before changing rendering or performance. Share one model builder between the live viewer and image capture. Why: avoid mismatched geometry, WebGL leaks and depth flicker.
- Use the single full-screen roof Designer for every roof layout entry point (lead, invoice proposal, proposals, menu); do not keep a second module editor. Why: a parallel legacy editor hid the redesign from users.

- Use Google Maps JavaScript satellite with a website-restricted connector browser key for the Designer, and Google Static Maps for proposal captures; never fall back to Esri or expose private GOOGLE_API_KEY. Use native vector heading and OverlayView projections. Why: keep imagery, metric panels and pointer hit testing aligned without disclosing credentials.
