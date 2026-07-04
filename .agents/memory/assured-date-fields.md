---
name: Assured date-field convention
description: Date fields in the Assured DB schema are stored as text (ISO string), but Zod parses them as Date objects — routes must convert before insert/update.
---

In `lib/db/src/schema`, date columns (e.g. `expiryDate`, `targetDate`, `notificationDeadline`) are defined as `text()` (ISO string storage).

The Orval-generated Zod schemas parse `format: date` OpenAPI fields as `Date` objects.

**Rule:** Before calling `db.insert().values()` or `db.update().set()`, spread parsed data and override date fields with `String(date)`:

```ts
const insertData = {
  ...parsed.data,
  expiryDate: parsed.data.expiryDate ? String(parsed.data.expiryDate) : undefined,
};
```

**Why:** Drizzle's `text()` column rejects `Date` object inputs — TypeScript catches this at compile time (TS2769 / TS2345). The mismatch is between OpenAPI `format: date` → Zod `Date` and Drizzle `text()` → string.

**How to apply:** Any new route that handles a date field from the API must apply this pattern. Applies to: `qip.ts` (targetDate), `records.ts` (expiryDate), `incidents.ts` (notificationDeadline, occurredAt).
