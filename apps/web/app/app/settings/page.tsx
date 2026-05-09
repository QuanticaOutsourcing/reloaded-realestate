import { apiFetch } from '@/lib/api';
import { BrandingForm } from './BrandingForm';

interface TenantMe {
  id: string;
  slug: string;
  name: string;
  vertical: string;
  status: string;
  brandConfig: Record<string, unknown>;
}

export const dynamic = 'force-dynamic';

export default async function SettingsPage(): Promise<JSX.Element> {
  const tenant = await apiFetch<TenantMe>('/api/v1/tenants/me');

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Impostazioni</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Personalizza l&apos;aspetto pubblico dei tuoi tour.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
          Identità
        </h2>
        <dl className="grid grid-cols-3 gap-2 text-sm border border-[var(--border)] rounded-md p-4">
          <dt className="text-[var(--muted-foreground)]">Nome</dt>
          <dd className="col-span-2">{tenant.name}</dd>
          <dt className="text-[var(--muted-foreground)]">Slug</dt>
          <dd className="col-span-2 font-mono">{tenant.slug}</dd>
          <dt className="text-[var(--muted-foreground)]">Settore</dt>
          <dd className="col-span-2">{tenant.vertical}</dd>
        </dl>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
          Branding tour
        </h2>
        <BrandingForm initial={tenant.brandConfig} />
      </section>
    </div>
  );
}
