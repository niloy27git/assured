---
name: Assured typecheck order
description: Must run typecheck:libs before api-server typecheck after any lib/db schema change, or stale declarations cause false TS2305 errors.
---

After adding or changing tables in `lib/db/src/schema/`, the lib must be rebuilt before the API server typecheck will pass:

```
pnpm run typecheck:libs          # rebuilds lib/db declarations
pnpm --filter @workspace/api-server run typecheck
```

**Why:** `artifacts/api-server` imports from `@workspace/db` (a composite lib). If the lib's `.d.ts` outputs are stale, tsc reports TS2305 "Module has no exported member" for every new table export — even though the source is correct. The error disappears after rebuilding the lib.

**How to apply:** Any session that touches `lib/db/src/schema/` must run `typecheck:libs` first.
