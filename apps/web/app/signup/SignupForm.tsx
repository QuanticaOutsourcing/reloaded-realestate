'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';

interface FieldErrors {
  tenantName?: string;
  slug?: string;
  vertical?: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerPassword?: string;
  form?: string;
}

export function SignupForm(): JSX.Element {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  const onSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const payload = {
      name: String(data.get('tenantName') ?? '').trim(),
      slug: String(data.get('slug') ?? '').trim().toLowerCase(),
      vertical: String(data.get('vertical') ?? 'REAL_ESTATE'),
      ownerName: String(data.get('ownerName') ?? '').trim(),
      ownerEmail: String(data.get('ownerEmail') ?? '').trim(),
      ownerPassword: String(data.get('ownerPassword') ?? ''),
    };

    setLoading(true);
    setErrors({});
    const response = await fetch('/api/proxy/tenants', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await response.json().catch(() => ({}));
    setLoading(false);

    if (!response.ok) {
      const issues = (json as { issues?: Array<{ path: string[]; message: string }> }).issues;
      if (Array.isArray(issues)) {
        const map: FieldErrors = {};
        for (const issue of issues) {
          const key = issue.path[0] as keyof FieldErrors | undefined;
          if (key) map[key] = issue.message;
        }
        setErrors(map);
      } else {
        const msg = (json as { message?: string }).message ?? `Errore (${response.status})`;
        setErrors({ form: msg });
        toast.error(msg);
      }
      return;
    }

    router.push('/app');
    router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field
        name="tenantName"
        label="Nome agenzia / struttura"
        placeholder="Agenzia Bianchi"
        required
        error={errors.tenantName}
      />
      <Field
        name="slug"
        label="Slug"
        placeholder="bianchi"
        hint="Solo lettere minuscole, numeri e trattini. Sarà parte degli URL."
        pattern="[a-z0-9-]+"
        required
        error={errors.slug}
      />
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Settore</span>
        <select
          name="vertical"
          defaultValue="REAL_ESTATE"
          className="border border-[var(--border)] rounded-md px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-[var(--ring)]"
        >
          <option value="REAL_ESTATE">Real estate (immobiliare)</option>
          <option value="HOSPITALITY">Hospitality (B&amp;B, vacation rentals)</option>
        </select>
        {errors.vertical ? (
          <span className="text-red-600 text-xs">{errors.vertical}</span>
        ) : null}
      </label>
      <hr className="border-[var(--border)]" />
      <Field
        name="ownerName"
        label="Il tuo nome"
        autoComplete="name"
        required
        error={errors.ownerName}
      />
      <Field
        name="ownerEmail"
        type="email"
        label="Email"
        autoComplete="email"
        required
        error={errors.ownerEmail}
      />
      <Field
        name="ownerPassword"
        type="password"
        label="Password"
        autoComplete="new-password"
        minLength={8}
        required
        error={errors.ownerPassword}
        hint="Minimo 8 caratteri."
      />
      {errors.form ? <p className="text-sm text-red-600">{errors.form}</p> : null}
      <Button type="submit" loading={loading} className="w-full">
        Crea account
      </Button>
    </form>
  );
}
