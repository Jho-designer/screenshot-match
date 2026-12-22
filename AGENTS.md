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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Shared account and campaign state lives in CampProvider under the root shell so campaign views share one authenticated session.
- AI generation and page inspection use authenticated server functions; browser code never calls the AI gateway directly.
- Public page fetching reads the URL directly on the server (public DNS check, validated redirects, size and time limits), falls back to Jina Reader, and caches results for 24h in `page_cache` (SQL in `docs/sql/`).
- Campaign assets use a shared validated schema and per-format Google Ads character counting to keep generation, editing and exports consistent.
- Each campaign is user-owned and protected by row-level access; demo campaigns stay in memory and are never saved as real analyses.
- Account email redirects use the browser origin and a public password-reset page; CampProvider observes recovery events centrally so email links and refreshed recovery sessions work without competing listeners.
