import Link from 'next/link';

import { MarketingFooter, MarketingHeader } from '@/components/marketing/MarketingHeader';

export const metadata = {
  title: 'Reloaded — guida cattura video',
  description:
    'Come catturare il video dell’immobile col telefono per ottenere il miglior tour 3D possibile.',
};

export default function CaptureGuidePage(): JSX.Element {
  return (
    <div className="min-h-screen flex flex-col">
      <MarketingHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-3xl px-6 pt-16 pb-12">
          <h1 className="text-4xl font-semibold tracking-tight">Guida cattura video</h1>
          <p className="mt-4 text-lg text-[var(--muted-foreground)]">
            5 minuti di lettura. Segui questi accorgimenti per ottenere un tour 3D
            nitido al primo tentativo, senza dover ricaricare il video.
          </p>
        </section>

        <section className="mx-auto max-w-3xl px-6 pb-10">
          <h2 className="text-2xl font-semibold mt-2">Prima di iniziare</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <Bullet>
              <strong>Luce naturale.</strong> Apri le tende, accendi tutte le luci
              interne. Tour catturati con luce calda morbida vengono molto meglio di
              quelli con sole diretto che fa contrasti netti.
            </Bullet>
            <Bullet>
              <strong>Spazi puliti.</strong> Persone, animali domestici, oggetti che
              si muovono in scena confondono COLMAP. Persone in casa vanno bene se
              restano ferme; sennò evitale.
            </Bullet>
            <Bullet>
              <strong>Smartphone recente.</strong> iPhone 12 o successivi, Android di
              fascia alta degli ultimi 3 anni. Non serve la 4K — Full HD basta. Più
              importante è la stabilizzazione ottica.
            </Bullet>
            <Bullet>
              <strong>Stabilizzatore opzionale.</strong> Un piccolo gimbal aiuta su
              spazi molto grandi (oltre 200 m²). Per appartamenti standard non serve.
            </Bullet>
          </ul>
        </section>

        <section className="mx-auto max-w-3xl px-6 pb-10">
          <h2 className="text-2xl font-semibold">Come muoversi</h2>
          <ol className="mt-4 space-y-4">
            <Step n={1} title="Pianifica un percorso continuo">
              Entra in casa dalla porta principale, fai un giro completo passando per
              ogni stanza, esci dalla stessa porta. Non saltare avanti e indietro: il
              video deve essere un’unica camminata.
            </Step>
            <Step n={2} title="Movimento lento e costante">
              Cammina circa metà della tua velocità normale. La fotocamera deve
              percorrere ogni spazio in modo che le immagini si sovrappongano per
              almeno il 70%.
            </Step>
            <Step n={3} title="Tieni il telefono orizzontale, leggermente inclinato in basso">
              Tieni la fotocamera all’altezza del petto, inclinata di ~15° verso
              il basso. Evita di puntare il soffitto e poi il pavimento — l’algoritmo
              perde traccia.
            </Step>
            <Step n={4} title="Rallenta nei punti di interesse">
              Fermati 2-3 secondi vicino a punti chiave: cucina, finestra panoramica,
              dettagli architettonici. Gli ospiti si soffermano lì, e il modello 3D
              avrà più dettaglio.
            </Step>
            <Step n={5} title="Per stanze piccole, fai un piccolo cerchio">
              In un bagno o ripostiglio, ruota su te stesso lentamente facendo un
              passo o due, invece di stare fermo a girare la fotocamera.
            </Step>
            <Step n={6} title="Durata totale: 1-3 minuti">
              Per un trilocale, 90-120 secondi. Per una villa, fino a 3 minuti. Se
              superi i 4-5 minuti il training sarà più lento e costoso senza
              migliorare la qualità in modo significativo.
            </Step>
          </ol>
        </section>

        <section className="mx-auto max-w-3xl px-6 pb-10">
          <h2 className="text-2xl font-semibold">Errori da evitare</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <Bullet kind="bad">
              Movimenti rapidi a scatti. Causano motion blur e fanno fallire COLMAP.
            </Bullet>
            <Bullet kind="bad">
              Specchi e finestre molto grandi. Riflettono e confondono
              l’algoritmo. Non sono un blocker, ma riducono la qualità nei pressi.
            </Bullet>
            <Bullet kind="bad">
              Superfici totalmente lisce e bianche (parete vuota, soffitti puri).
              Mancano texture. Se possibile, includi un quadro o una pianta nel campo
              visivo.
            </Bullet>
            <Bullet kind="bad">
              Riprendere lo stesso punto da troppo lontano e troppo vicino. Mantieni
              la distanza relativamente costante mentre giri.
            </Bullet>
          </ul>
        </section>

        <section className="mx-auto max-w-3xl px-6 pb-10">
          <h2 className="text-2xl font-semibold">Tempo medio di elaborazione</h2>
          <p className="mt-3 text-sm text-[var(--muted-foreground)]">
            Una volta caricato il video, l’elaborazione passa da{' '}
            <span className="font-mono">QUEUED</span> a{' '}
            <span className="font-mono">READY</span> in 30-60 minuti, in base alla
            metratura. Puoi chiudere la pagina, ti notifichiamo via email quando il
            tour è pronto.
          </p>
        </section>

        <section className="mx-auto max-w-3xl px-6 py-12 text-center">
          <h2 className="text-2xl font-semibold">Pronto?</h2>
          <p className="mt-2 text-[var(--muted-foreground)]">
            Crea il primo tour: il primo della tua agenzia è gratis come prova.
          </p>
          <Link
            href="/signup"
            className="inline-flex mt-6 px-6 py-3 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] font-medium"
          >
            Crea account
          </Link>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}

function Bullet({
  children,
  kind = 'ok',
}: {
  children: React.ReactNode;
  kind?: 'ok' | 'bad';
}): JSX.Element {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden
        className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
          kind === 'ok' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}
      >
        {kind === 'ok' ? '✓' : '×'}
      </span>
      <span>{children}</span>
    </li>
  );
}

function Step({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
}): JSX.Element {
  return (
    <li className="flex gap-4 border border-[var(--border)] rounded-lg p-5">
      <span className="shrink-0 w-8 h-8 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center text-sm font-semibold">
        {n}
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">{children}</p>
      </div>
    </li>
  );
}
