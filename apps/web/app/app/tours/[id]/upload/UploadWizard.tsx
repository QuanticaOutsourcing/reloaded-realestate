'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';

type Step = 'idle' | 'requesting' | 'uploading' | 'uploaded' | 'starting' | 'error';

interface UploadWizardProps {
  tourId: string;
  initialStatus: string;
}

interface PresignResponse {
  uploadUrl: string;
  key: string;
  expiresIn: number;
}

const MAX_FILE_BYTES = 2 * 1024 * 1024 * 1024;
const ACCEPTED_VIDEO = ['video/mp4', 'video/quicktime', 'video/x-matroska'];

export function UploadWizard({ tourId, initialStatus }: UploadWizardProps): JSX.Element {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>('idle');
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const onSelect = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (selected.size > MAX_FILE_BYTES) {
      setError('File troppo grande (max 2 GB).');
      return;
    }
    if (!ACCEPTED_VIDEO.includes(selected.type)) {
      setError(`Formato non supportato: ${selected.type || 'sconosciuto'}.`);
      return;
    }
    setFile(selected);
    setError(null);
  };

  const onUpload = async (): Promise<void> => {
    if (!file) return;
    setStep('requesting');
    setError(null);
    setProgress(0);

    let presign: PresignResponse;
    try {
      const res = await fetch(`/api/proxy/tours/${tourId}/upload`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type,
          contentLength: file.size,
        }),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `presign ${res.status}`);
      }
      presign = (await res.json()) as PresignResponse;
    } catch (err) {
      setStep('error');
      setError(err instanceof Error ? err.message : String(err));
      return;
    }

    setStep('uploading');
    try {
      await uploadWithProgress(presign.uploadUrl, file, (p) => setProgress(p));
      setStep('uploaded');
      setProgress(1);
    } catch (err) {
      setStep('error');
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const onStartProcessing = async (): Promise<void> => {
    setStep('starting');
    const res = await fetch(`/api/proxy/tours/${tourId}/process`, { method: 'POST' });
    if (!res.ok) {
      const txt = await res.text();
      setStep('error');
      setError(txt || `process ${res.status}`);
      toast.error('Avvio elaborazione fallito.');
      return;
    }
    toast.success('Elaborazione avviata. Tempo stimato: 30-60 minuti.');
    router.push(`/app/tours/${tourId}`);
    router.refresh();
  };

  return (
    <div className="space-y-4">
      {step === 'idle' || step === 'requesting' || (step === 'error' && !file) ? (
        <>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full border-2 border-dashed border-[var(--border)] rounded-md py-12 text-center hover:bg-[var(--muted)] transition"
          >
            <p className="text-sm font-medium">Tocca per selezionare un video</p>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">
              MP4, MOV o MKV · max 2 GB
            </p>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="video/mp4,video/quicktime,video/x-matroska"
            capture="environment"
            className="hidden"
            onChange={onSelect}
          />
        </>
      ) : null}

      {file && step !== 'uploaded' && step !== 'starting' ? (
        <div className="border border-[var(--border)] rounded-md p-4 space-y-3">
          <div>
            <p className="text-sm font-medium truncate">{file.name}</p>
            <p className="text-xs text-[var(--muted-foreground)]">
              {(file.size / 1024 / 1024).toFixed(1)} MB
            </p>
          </div>
          {step === 'uploading' ? (
            <div className="h-2 bg-[var(--muted)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--primary)] transition-all"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          ) : null}
          <div className="flex gap-2">
            <Button onClick={onUpload} loading={step === 'uploading' || step === 'requesting'}>
              {step === 'uploading'
                ? `Caricamento ${Math.round(progress * 100)}%`
                : 'Carica video'}
            </Button>
            {step === 'idle' || step === 'error' ? (
              <Button variant="ghost" onClick={() => setFile(null)}>
                Cambia file
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {step === 'uploaded' ? (
        <div className="border border-[var(--border)] rounded-md p-4 space-y-3">
          <p className="text-sm font-medium text-green-700">✓ Video caricato.</p>
          <p className="text-xs text-[var(--muted-foreground)]">
            Premi avvia per iniziare l&apos;elaborazione (COLMAP → Training → LOD).
            Riceverai una notifica quando il tour sarà pronto.
          </p>
          <Button onClick={onStartProcessing}>Avvia elaborazione</Button>
        </div>
      ) : null}

      {error ? (
        <p className="text-sm text-red-600 break-words">Errore: {error}</p>
      ) : null}

      <p className="text-xs text-[var(--muted-foreground)]">
        Stato corrente: <span className="font-mono">{initialStatus}</span>
      </p>
    </div>
  );
}

function uploadWithProgress(
  url: string,
  file: File,
  onProgress: (fraction: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('content-type', file.type);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`upload ${xhr.status}: ${xhr.responseText}`));
    };
    xhr.onerror = () => reject(new Error('network error during upload'));
    xhr.send(file);
  });
}
