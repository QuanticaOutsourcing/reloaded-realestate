# Pricing Strategy

## Status

🟡 **Hypothesis stage** — not validated yet. Lock dopo 15 interviste.

## Modello scelto

**Tier per metratura**, one-shot per tour, hosting permanente incluso.

Source of truth: `packages/shared/src/pricing.ts`

## Tier (validation hypothesis)

### Real estate

| Tier | Label | Range m² | Prezzo |
|------|-------|----------|--------|
| XS | Monolocale / studio | ≤50 | €49 |
| S | Bilocale | 51-100 | €69 |
| M | Trilocale | 101-150 | €99 |
| L | Quadrilocale / villa piccola | 151-250 | €149 |
| XL | Villa / commerciale | 250+ | €199 |

### Hospitality (B&B / vacation rentals)

| Tier | Label | Range m² | Prezzo |
|------|-------|----------|--------|
| XS | Singola camera B&B | ≤50 | €59 |
| S | B&B piccolo | 51-100 | €89 |
| M | B&B medio | 101-150 | €129 |
| L | Casa vacanze grande | 151-250 | €179 |
| XL | Hotel / dimora storica | 250+ | €249 |

Hospitality 20% premium perché tour stays online for years e drives recurring bookings → ROI più chiaro.

## Unit economics

Per tour @ €69 (S real estate):

```
Revenue                        €69.00
─ Training GPU                  €0.50
─ Storage 1y                    €0.03
─ Bandwidth 1y                  €0.10
─ Failure buffer                €0.60
─ Customer support              €1.50
─ Stripe fees                   €1.28
                              ───────
Costi variabili totali          €4.01
                              ───────
Margine lordo                  €64.99 (94%)
```

Margini eccellenti su tutti i tier. Limite NON è economics ma willingness to pay.

## Validation plan

Durante le 15 interviste, testare elasticità prezzo:

> "Se questo tour costasse €X per il tuo trilocale tipo, quanti ne faresti al mese?"

Domandare per €49, €99, €149 e tracciare le risposte. Output:
- Cliente compra a €49 ma non a €99 → mass market sensitive
- Cliente indifferente fra €49 e €149 → premium positioning, prezzo basso lascia margine sul tavolo
- Cliente non compra neanche a €49 → product-market fit issue, non pricing

## Strategie alternative considerate (e scartate)

### Subscription per agenzia
Scartato perché:
- Volumi B&B/agenzie boutique troppo bassi per giustificare flat fee
- Agenzie generaliste non vogliono altro fixed cost mensile
- Mental model real estate è "pago per servizio prestato", non subscription

### Pricing per stanze
Scartato perché:
- Non standard di settore (settore usa metratura)
- Frizione di scelta (3 o 4 stanze?)
- Gaming risk (sotto-dichiarazione)

### Pricing % su valore immobile
Scartato perché:
- Agenzie odiano % su valore (psicologico, già lottano con commissioni)
- Verification problem (chi controlla prezzo dichiarato)
- Costo produzione non scala col valore casa
- Pattern fallito storicamente nel settore (Matterport ha provato e tornato a flat)

## Future iterations

Dopo M4 (validazione 5 clienti pilot), considerare:

1. **Volume discount automatico** — agenzie con > 20 tour/mese sblocccano -15%
2. **Subscription opt-in** — chi fa > 5 tour/mese può switchare a "tutto incluso €299/mese"
3. **Add-on premium** — floor plan (+€30), rush 24h (+€30), branding white-label (+€20)
4. **Enterprise tier** — > 100 tour/mese, custom contract, dedicated support
