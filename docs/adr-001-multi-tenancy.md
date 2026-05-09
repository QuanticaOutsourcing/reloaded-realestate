# ADR-001: Multi-tenancy strategy

**Status**: Accepted
**Date**: 2026-05-09

## Contesto

Reloaded è una piattaforma SaaS con due verticali (real estate, hospitality) e clienti che possono andare da singoli host B&B a network di agenzie immobiliari con decine di utenti. Serve isolamento dei dati a livello tenant + flessibilità di scaling.

## Opzioni considerate

### A — Schema-per-tenant
- Pro: isolamento massimo, no rischio query cross-tenant
- Pro: migrazioni indipendenti per tenant (raro caso)
- Contro: complessità operativa (N schemi, connection pooling)
- Contro: difficile fare query analytics aggregate
- Contro: scaling > 100 tenant diventa pesante

### B — Single-schema + tenant_id colonna + RLS
- Pro: semplicità operativa, una sola DB, una sola migrazione
- Pro: query cross-tenant facili (analytics, billing aggregator)
- Pro: RLS Postgres come safety net automatico
- Contro: query "dimenticate" senza tenant_id sono pericolose (RLS le blocca, ma in dev può confondere)
- Contro: noisy neighbor su query sbilanciate

### C — Database-per-tenant
- Pro: isolamento totale incluso a livello infra
- Contro: costo infra esplode con il numero tenant
- Contro: ops nightmare per piccoli SaaS

## Decisione

**Opzione B: single-schema + RLS.**

Ragioni:
1. Stage early — semplicità operativa > performance ottimizzazione prematura
2. Volumi previsti M0-M3: < 500 tenant, < 10k tours/mese — ampiamente gestibile
3. Esperienza pregressa positiva con il pattern (Quantica già usa pattern simile su altro prodotto)
4. RLS Postgres è production-grade e battle-tested

## Implementazione

- Tutte le tabelle tenant-scoped hanno colonna `tenant_id UUID NOT NULL`
- Indici composite `(tenant_id, ...)` per query tipiche
- RLS policy in `packages/db/prisma/sql/rls.sql`
- Postgres role `reloaded_app` ha RLS enforced; `reloaded_admin` ha BYPASSRLS per migrazioni e cross-tenant analytics
- API setta `SET LOCAL app.current_tenant_id` all'inizio di ogni request authenticated via `TenancyInterceptor`

## Conseguenze

- Migrazione futura a schema-per-tenant possibile ma non banale (tenant data export tool needed)
- Analytics cross-tenant facili
- Worker che processa jobs cross-tenant deve usare `reloaded_admin` role per evitare deadlock con tenant context
