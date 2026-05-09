import { MarketingFooter, MarketingHeader } from '@/components/marketing/MarketingHeader';
import { VerticalLanding } from '@/components/marketing/VerticalLanding';

export const metadata = {
  title: 'Reloaded — per B&B e vacation rentals',
  description:
    'Tour 3D fotorealistici della tua struttura. Più prenotazioni dirette, meno cancellazioni, ospiti che arrivano sapendo cosa aspettarsi.',
};

export default function PerBnbPage(): JSX.Element {
  return (
    <div className="min-h-screen flex flex-col">
      <MarketingHeader />
      <VerticalLanding
        badge="Per B&B e vacation rentals"
        title="Più prenotazioni dirette. Meno cancellazioni dell’ultimo minuto."
        intro="Le foto bidimensionali non bastano più. Un tour 3D mostra com’è davvero la tua struttura: gli ospiti prenotano con fiducia e arrivano già sapendo cosa aspettarsi."
        primaryCta="Carica la tua struttura"
        features={[
          {
            title: 'Mostra tutto, niente sorprese',
            body: 'Gli ospiti vedono spazi, luci, vista, dimensioni reali. Meno reclami, meno richieste di rimborso.',
          },
          {
            title: 'Aumenta prenotazioni dirette',
            body: 'Embed il tour sul tuo sito e bypassa le commissioni di Booking/Airbnb sulle prenotazioni che chiudi tu.',
          },
          {
            title: 'Hosting pluriennale',
            body: 'Una volta caricato, il tour resta online per anni. Lo stesso video lavora ogni stagione.',
          },
          {
            title: 'Analytics per stanza',
            body: 'Capisci quali stanze attirano più attenzione e dove gli ospiti si soffermano. Spunti utili per il pricing.',
          },
          {
            title: 'White-label per property manager',
            body: 'Gestisci più strutture sotto lo stesso brand. Logo e colori applicati automaticamente a ogni tour.',
          },
          {
            title: 'Niente camere costose',
            body: 'Cattura col telefono. Niente Matterport, niente Insta360, niente fotografi a giornata.',
          },
        ]}
        workflow={[
          {
            step: 1,
            title: 'Crea la struttura',
            body: 'B&B, casa vacanze, hotel boutique. Il prezzo del tour scala con la dimensione, non con il numero di stanze.',
          },
          {
            step: 2,
            title: 'Cattura il video',
            body: 'Cammina lentamente attraverso ogni ambiente al naturale, di giorno con tende aperte. 2-3 minuti bastano.',
          },
          {
            step: 3,
            title: 'Embed sui canali',
            body: 'Aggiungi il tour al tuo sito, Booking listing, email di conferma prenotazione. Funziona su mobile e desktop.',
          },
          {
            step: 4,
            title: 'Aggiorna stagionalmente',
            body: 'Hai rifatto il giardino o il salotto? Carica un nuovo video, il vecchio tour viene sostituito senza cambiare URL.',
          },
        ]}
        testimonialQuote="Da quando abbiamo aggiunto il tour 3D alla pagina di prenotazione diretta, le richieste di chiarimento via email si sono dimezzate."
        testimonialAuthor="Manager di B&B pilota (in arrivo)"
      />
      <MarketingFooter />
    </div>
  );
}
