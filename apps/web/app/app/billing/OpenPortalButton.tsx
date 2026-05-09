'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';

export function OpenPortalButton(): JSX.Element {
  const [loading, setLoading] = useState(false);

  const onClick = async (): Promise<void> => {
    setLoading(true);
    const response = await fetch('/api/proxy/billing/portal', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        returnUrl: `${window.location.origin}/app/billing`,
      }),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      setLoading(false);
      toast.error((json as { message?: string }).message ?? `Errore (${response.status})`);
      return;
    }
    window.location.href = (json as { url: string }).url;
  };

  return (
    <Button onClick={onClick} loading={loading}>
      Apri portale Stripe
    </Button>
  );
}
