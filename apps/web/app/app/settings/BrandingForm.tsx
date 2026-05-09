'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';

interface BrandingFormProps {
  initial: Record<string, unknown>;
}

export function BrandingForm({ initial }: BrandingFormProps): JSX.Element {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const payload: Record<string, unknown> = {};
    const primary = String(data.get('primaryColor') ?? '').trim();
    const accent = String(data.get('accentColor') ?? '').trim();
    const logo = String(data.get('logoUrl') ?? '').trim();
    const watermark = data.get('watermark') === 'on';
    if (primary) payload.primaryColor = primary;
    if (accent) payload.accentColor = accent;
    if (logo) payload.logoUrl = logo;
    payload.watermark = watermark;

    setLoading(true);
    setError(null);

    const response = await fetch('/api/proxy/tenants/me/branding', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    setLoading(false);

    if (!response.ok) {
      const msg = (json as { message?: string }).message ?? `Errore (${response.status})`;
      setError(msg);
      toast.error(msg);
      return;
    }
    toast.success('Branding aggiornato');
    router.refresh();
  };

  const primaryColor = stringOr(initial.primaryColor, '#111827');
  const accentColor = stringOr(initial.accentColor, '#ffffff');
  const logoUrl = stringOr(initial.logoUrl, '');
  const watermark = boolOr(initial.watermark, true);

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field
        name="primaryColor"
        label="Colore primario"
        defaultValue={primaryColor}
        pattern="#[0-9a-fA-F]{6}"
        hint="Esadecimale tipo #1f2937 — usato nell'header pubblico del tour."
      />
      <Field
        name="accentColor"
        label="Colore accento"
        defaultValue={accentColor}
        pattern="#[0-9a-fA-F]{6}"
      />
      <Field
        name="logoUrl"
        type="url"
        label="URL logo"
        defaultValue={logoUrl}
        placeholder="https://example.com/logo.svg"
        hint="PNG o SVG. Lascia vuoto per nessun logo."
      />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="watermark" defaultChecked={watermark} />
        Mostra watermark Reloaded sui tour pubblici
      </label>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Button type="submit" loading={loading}>
        Salva branding
      </Button>
    </form>
  );
}

function stringOr(v: unknown, fallback: string): string {
  return typeof v === 'string' ? v : fallback;
}
function boolOr(v: unknown, fallback: boolean): boolean {
  return typeof v === 'boolean' ? v : fallback;
}
