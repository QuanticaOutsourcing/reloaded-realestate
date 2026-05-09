'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { signIn } from '@/lib/auth-client';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';

export function LoginForm(): JSX.Element {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});

  const onSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');

    const fieldErrors: typeof errors = {};
    if (!email) fieldErrors.email = 'Email obbligatoria';
    if (!password) fieldErrors.password = 'Password obbligatoria';
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);
    setErrors({});
    const result = await signIn.email({ email, password });
    setLoading(false);

    if (result.error) {
      const message = result.error.message ?? 'Credenziali non valide';
      setErrors({ form: message });
      toast.error(message);
      return;
    }

    router.push('/app');
    router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field name="email" type="email" label="Email" autoComplete="email" required error={errors.email} />
      <Field
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        required
        error={errors.password}
      />
      {errors.form ? <p className="text-sm text-red-600">{errors.form}</p> : null}
      <Button type="submit" loading={loading} className="w-full">
        Accedi
      </Button>
    </form>
  );
}
