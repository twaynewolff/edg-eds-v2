# AGENTS.md

Edge Delivery Services. Read a block first. Omissions are in the repo or known.

## Avoid
- `scripts/aem.js` is vendored. Never edit.
- Markup comes from the backend. `curl localhost:3000/x.plain.html` first.
- `buildAutoBlocks` rewrites content before your block runs.
- Authors omit and add cells. Decorate defensively.
- No build step; devDependencies only.
- Scope CSS to `.blockname`; `-wrapper`/`-container` are section classes.
- `fragment/fragment.js` is the only cross-block import. Otherwise use `/scripts/`.

## Project: Oklahoma agencies
- Three agencies in one repo: OKDHS `/okdhs`, OHCA `/ohca`, Health `/health`.
- Scope: the three agency home pages plus their top-level landing pages only.
- Shared `/nav` = State Agencies bar only. Shared `/footer` = grey Oklahoma.gov bar only.
- Each agency has its own `/<agency>/nav` and `/<agency>/footer`.
- `header.js`/`footer.js` pick the agency fragment from the page path (`AGENCIES` list); `agency-nav`/`agency-footer` metadata overrides. No metadata sheet.
- Links to pages not migrated into this workspace: absolute `https://oklahoma.gov/...html`. Relative only for pages that exist here.
- Never upload to DA, preview or publish unless the user asks. Never push.

## Outdated
- `fstab.yaml`, `helix-query.yaml`, `paths.json` are retired. Config lives at tools.aem.live.

## Remember
- `npx -y @adobe/aem-cli up`: local code, previewed content.
- Merging `main` ships code; content publishes separately.
- A PR without a `{branch}--edg-eds-v2--twaynewolff.aem.page/{path}` link is rejected.
- All committed files are served. Use `.hlxignore`.
- Skills: `/plugin marketplace add adobe/skills`, then `aem-edge-delivery-services` (24 skills, incl. `docs-search`).
