'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';

interface CreateTourButtonProps {
  propertyId: string;
}

export function CreateTourButton({ propertyId }: CreateTourButtonProps): JSX.Element {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const onClick = async (): Promise<void> => {
    setLoading(true);
    const response = await fetch('/api/proxy/tours', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ propertyId }),
    });
    const json = await response.json().catch(() => ({}));
    setLoading(false);
    if (!response.ok) {
      toast.error((json as { message?: string }).message ?? `Errore (${response.status})`);
      return;
    }
    const tour = json as { id: string };
    router.push(`/app/tours/${tour.id}/upload`);
  };

  return (
    <Button onClick={onClick} loading={loading}>
      + Nuovo tour
    </Button>
  );
}
