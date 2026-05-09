import { MarketingFooter, MarketingHeader } from '@/components/marketing/MarketingHeader';
import { VerticalLanding } from '@/components/marketing/VerticalLanding';

export const metadata = {
  title: 'Reloaded — per agenzie immobiliari',
  description:
    'Tour 3D fotorealistici degli immobili catturati col telefono, in 60 minuti. Aumenta lead e riduci visite a vuoto.',
};

export default function PerAgenziePage(): JSX.Element {
  return (
    <div className="min-h-screen flex flex-col">
      <MarketingHeader />
      <VerticalLanding
        badge="Per agenzie immobiliari"
        title="Vendi e affitti più veloci con tour 3D che convincono."
        intro="Cattura un video col telefono. Reloaded lo trasforma in un tour interattivo che il cliente esplora dal browser. Meno visite a vuoto, più lead qualificati, ascolti decuplicati sui portali."
        primaryCta="Prova con un immobile"
        features={[
          {
            title: 'Cattura col telefono',
            body: 'Niente camere a 360°, niente droni, niente operatori. Bastano 2-3 minuti di video con il tuo smartphone.',
          },
          {
            title: 'Pronto in 60 minuti',
            body: 'Pipeline GPU automatica: COLMAP → 3D Gaussian Splatting → tour pubblico ottimizzato per mobile.',
          },
          {
            title: 'Embed sul tuo sito',
            body: 'Iframe pronto per il tuo sito o per Idealista, Casa.it, Immobiliare.it. Zero configurazione.',
          },
          {
            title: 'Branding agenzia',
            body: 'Logo, colori, dominio personalizzato. Il tour resta tuo, non sembra fatto da un servizio terzo.',
          },
          {
            title: 'Analytics integrato',
            body: 'Vedi quante volte un immobile è stato esplorato, da quale device, da dove. Capisci cosa funziona.',
          },
          {
            title: 'Pay per tour',
            body: 'Niente abbonamento. Paghi solo gli immobili che pubblichi, prezzo basato sulla metratura.',
          },
        ]}
        workflow={[
          {
            step: 1,
            title: 'Crea l’immobile dal dashboard',
            body: 'Inserisci titolo, indirizzo, metratura. Riceveresti subito una stima del prezzo del tour.',
          },
          {
            step: 2,
            title: 'Cattura il video',
            body: 'Usa il telefono dell’agente in visita. Segui la guida cattura per evitare zone scure e movimenti rapidi.',
          },
          {
            step: 3,
            title: 'Carica e avvia',
            body: 'Upload diretto dal browser, tap su “Avvia elaborazione”. Il tour passa da QUEUED a READY in ~60 minuti.',
          },
          {
            step: 4,
            title: 'Condividi e incassa',
            body: 'Link pubblico o embed sui portali. Tracking visualizzazioni in dashboard, fattura emessa via Stripe automaticamente.',
          },
        ]}
      />
      <MarketingFooter />
    </div>
  );
}
