import { apiFetch } from '@/lib/api';
import { OpenPortalButton } from './OpenPortalButton';

interface TenantStats {
  totalViews: number;
  totalTours: number;
  toursReady: number;
  toursProcessing: number;
}

interface InvoiceRow {
  id: string;
  status: string;
  totalCents: number;
  currency: string;
  paidAt: string | null;
  hostedInvoiceUrl: string | null;
  createdAt: string;
}

export const dynamic = 'force-dynamic';

function formatEur(cents: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'eur' }).format(
    cents / 100,
  );
}

export default async function BillingPage(): Promise<JSX.Element> {
  const [stats, invoices] = await Promise.all([
    apiFetch<TenantStats>('/api/v1/analytics/overview').catch(
      () => null as TenantStats | null,
    ),
    apiFetch<InvoiceRow[]>('/api/v1/billing/invoices').catch(() => [] as InvoiceRow[]),
  ]);

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Fatturazione</h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Gestisci metodo di pagamento e fatture tramite il portale Stripe.
          </p>
        </div>
        <OpenPortalButton />
      </div>

      {stats ? (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card label="Tour totali" value={stats.totalTours.toString()} />
          <Card label="Pronti" value={stats.toursReady.toString()} />
          <Card label="In lavorazione" value={stats.toursProcessing.toString()} />
          <Card label="Visualizzazioni" value={stats.totalViews.toString()} />
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
          Fatture
        </h2>
        {invoices.length === 0 ? (
          <div className="border border-dashed border-[var(--border)] rounded-md p-6 text-sm text-[var(--muted-foreground)]">
            Nessuna fattura ancora. Le fatture vengono emesse automaticamente quando un
            tour passa allo stato “Pronto”.
          </div>
        ) : (
          <ul className="border border-[var(--border)] rounded-md divide-y divide-[var(--border)]">
            {invoices.map((inv) => (
              <li key={inv.id} className="px-4 py-3 flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium">{formatEur(inv.totalCents)}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {new Date(inv.createdAt).toLocaleDateString('it-IT')} · {inv.status}
                  </p>
                </div>
                {inv.hostedInvoiceUrl ? (
                  <a
                    href={inv.hostedInvoiceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm underline"
                  >
                    Apri
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Card({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div className="border border-[var(--border)] rounded-md p-4">
      <p className="text-xs text-[var(--muted-foreground)]">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}
