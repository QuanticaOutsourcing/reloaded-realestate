'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';

const PROPERTY_TYPES = [
  ['APARTMENT', 'Appartamento'],
  ['HOUSE', 'Casa indipendente'],
  ['VILLA', 'Villa'],
  ['COMMERCIAL', 'Commerciale'],
  ['LAND', 'Terreno'],
  ['BNB', 'B&B'],
  ['HOTEL_ROOM', 'Camera hotel'],
  ['HOTEL_PROPERTY', 'Hotel'],
  ['SHORT_TERM_RENTAL', 'Affitto breve'],
  ['OTHER', 'Altro'],
] as const;

export function PropertyForm(): JSX.Element {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);

    const sizeStr = String(data.get('sizeM2') ?? '').trim();
    const payload: Record<string, unknown> = {
      title: String(data.get('title') ?? '').trim(),
      type: String(data.get('type') ?? 'APARTMENT'),
      city: String(data.get('city') ?? '').trim() || undefined,
      address: String(data.get('address') ?? '').trim() || undefined,
      country: String(data.get('country') ?? 'IT'),
    };
    if (sizeStr) payload.sizeM2 = Number(sizeStr);

    setLoading(true);
    setError(null);

    const response = await fetch('/api/proxy/properties', {
      method: 'POST',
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

    const created = json as { id: string };
    toast.success('Immobile creato');
    router.push(`/app/properties/${created.id}`);
    router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field name="title" label="Titolo" required placeholder="Trilocale via Roma 12" />
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Tipo</span>
        <select
          name="type"
          defaultValue="APARTMENT"
          className="border border-[var(--border)] rounded-md px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-[var(--ring)]"
        >
          {PROPERTY_TYPES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <Field name="sizeM2" type="number" label="Metri quadri" min={1} max={10000} placeholder="100" />
      <Field name="city" label="Città" placeholder="Milano" />
      <Field name="address" label="Indirizzo" placeholder="Via Roma 12" />
      <Field name="country" label="Paese (ISO 2)" defaultValue="IT" maxLength={2} />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="flex gap-3">
        <Button type="submit" loading={loading}>
          Crea immobile
        </Button>
      </div>
    </form>
  );
}
