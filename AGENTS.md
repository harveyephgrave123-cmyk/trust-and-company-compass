<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Global search uses the shared identity-only matcher in `src/lib/search.ts`; relationship data is revealed separately to avoid returning connected records as search hits.
- Trust overviews use a dedicated presentation within the search page; secondary details expand in place to keep company and individual summaries unchanged.
- Ledger views scope entries through `entriesForEntity` before balances or search; selectable records come from the relationship graph so all supported entity kinds share one identity source.
- Relationship maps derive focused layouts from the shared relationship graph; direct connections are the default view, extended connections are opt-in, and the interactive canvas renders client-side only.
- Approved workspace records, relationships, history and pending changes come from the shared authenticated workspace query; submissions and reviews use transactional Lovable Cloud functions, never direct client table writes.
