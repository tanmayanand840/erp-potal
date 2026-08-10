# Architecture

The service uses Express routes, authentication/role middleware and Zod validation. Controllers are intentionally thin in this small codebase; the stock-critical implementation is isolated in `services/challan.service.ts`.

```text
React UI → REST API → middleware + validators → services → Prisma transaction → PostgreSQL
                                              └→ JWT role authorization
```

Prisma relationships cover users as creators, customer follow-ups/challans, product movements/challan items, and immutable challan item snapshots.
