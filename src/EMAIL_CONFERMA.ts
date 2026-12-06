/**
 * ============================================================================
 * MODO STAYS — FILE UNICO EMAIL DI CONFERMA & APPLICAZIONE
 * ============================================================================
 *
 * Supporta 3 lingue (EN, FR, IT) e due stati principali:
 * - 'requested': Conferma ricezione richiesta soggiorno (Fase 1) + elenco documenti Fase 2
 * - 'paid' / 'blocked': Conferma approvazione & blocco date
 *
 * INVIO REALE SENZA COMPRARE UN DOMINIO (GRATIS CON GMAIL):
 * GMAIL_WEBHOOK_URL = https://script.google.com/macros/s/.../exec
 * HOST_NOTIFICATION_EMAIL = tua@gmail.com
 * ============================================================================
 */

import type { AppLanguage, BookingRecord, Suite, SuiteLocation } from './types.ts';

export const IMPOSTAZIONI_EMAIL = {
  oggetto: 'Modo Stays — {statusLabel} · {suiteName} ({bookingId})',
  titoloBenvenuto: 'Application received',
  messaggioApertura:
    'Thank you for applying with Modo Stays. Below you will find your request summary and the next steps in our 5-phase selection process.',
  istruzioniCheckIn:
    'Move-in details, keys and welcome notes will be shared once your rental agreement and 1-month refundable deposit are finalized.',
  notaPagamentoProva:
    'Request recorded without automatic card charge or automatic calendar lock.',
  emailContatto: 'ospitalita@modostays.com',
  emailNotificaHost: '',
  firma: 'The Modo Stays Team',
  visionFooter:
    'Thoughtfully designed apartments. Prime locations. Effortless experiences.',
};

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateReadable(iso: string, lang: AppLanguage): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const [y, m, d] = parts;
  const monthsByLang: Record<AppLanguage, string[]> = {
    en: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
    fr: [
      'janvier',
      'février',
      'mars',
      'avril',
      'mai',
      'juin',
      'juillet',
      'août',
      'septembre',
      'octobre',
      'novembre',
      'décembre',
    ],
    it: [
      'gennaio',
      'febbraio',
      'marzo',
      'aprile',
      'maggio',
      'giugno',
      'luglio',
      'agosto',
      'settembre',
      'ottobre',
      'novembre',
      'dicembre',
    ],
  };
  return `${d} ${monthsByLang[lang][(m - 1) % 12]} ${y}`;
}

function calcolaNotti(checkIn: string, checkOut: string): number {
  const a = new Date(`${checkIn}T00:00:00Z`).getTime();
  const b = new Date(`${checkOut}T00:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 30;
  return Math.max(1, Math.round((b - a) / (1000 * 60 * 60 * 24)));
}

interface EmailCopyStrings {
  statusRequestLabel: string;
  statusApprovedLabel: string;
  headerRequest: string;
  headerApproved: string;
  greetingPrefix: string;
  introRequest: string;
  introApproved: string;
  summaryTitle: string;
  moveInLabel: string;
  moveOutLabel: string;
  durationLabel: string;
  nightsWord: string;
  guestsWord: string;
  monthlyRentLabel: string;
  depositLabel: string;
  statusRowLabel: string;
  phase2Title: string;
  phase2Body: string;
  phase2Items: string[];
  phase3Note: string;
  contactLine: string;
  signOff: string;
  teamName: string;
  nonBlockingNote: string;
}

const EMAIL_COPY: Record<AppLanguage, EmailCopyStrings> = {
  en: {
    statusRequestLabel: 'Booking Request Received',
    statusApprovedLabel: 'Stay Approved & Calendar Confirmed',
    headerRequest: 'Application Summary',
    headerApproved: 'Booking Confirmation',
    greetingPrefix: 'Hello',
    introRequest:
      'Thank you for submitting your mid-to-long term booking request with Modo Stays. Our team is reviewing your application and will follow up shortly with the Phase 2 document checklist.',
    introApproved:
      'Great news—your stay with Modo Stays has been approved and your dates are now reserved on our calendar.',
    summaryTitle: 'Apartment & Stay Summary',
    moveInLabel: 'Preferred Move-in',
    moveOutLabel: 'Preferred Move-out',
    durationLabel: 'Duration & Occupants',
    nightsWord: 'nights',
    guestsWord: 'occupant(s)',
    monthlyRentLabel: 'Monthly Rent (all bills included)',
    depositLabel: 'Refundable Security Deposit (1 month)',
    statusRowLabel: 'Application Status',
    phase2Title: 'Next Steps (Phase 2 & 3)',
    phase2Body:
      'To prepare your application for approval, we will request the following documents in our next email:',
    phase2Items: [
      'Valid ID or Passport',
      'Proof of financial stability (recent payslip, personal/parents bank statement, or employment/university letter)',
      'One personal reference (previous landlord or family contact)',
      'Optional short video call with our team to answer any questions',
    ],
    phase3Note:
      'Contract & Priority: Once approved, we send the contract for you to sign and return; we countersign and send it back, then you pay your first month. On Day 1 at move-in, you sign the condition report and pay the 1-month security deposit. Priority goes to the first completed contract.',
    contactLine: 'For any questions, reply to this email or write to',
    signOff: 'Warm regards,',
    teamName: 'The Modo Stays Team',
    nonBlockingNote:
      'Note: Submitting a request does not block calendar dates automatically; dates are locked only once your contract is finalized.',
  },
  fr: {
    statusRequestLabel: 'Demande de Location Reçue',
    statusApprovedLabel: 'Séjour Approuvé & Confirmé',
    headerRequest: 'Récapitulatif de Demande',
    headerApproved: 'Confirmation de Séjour',
    greetingPrefix: 'Bonjour',
    introRequest:
      'Merci pour votre demande de location moyen/long terme avec Modo Stays. Notre équipe examine votre dossier et vous enverra très vite la liste détaillée des documents (Phase 2).',
    introApproved:
      'Bonne nouvelle : votre séjour Modo Stays est approuvé et vos dates sont désormais réservées sur notre calendrier.',
    summaryTitle: 'Récapitulatif du Logement',
    moveInLabel: 'Date d’entrée souhaitée',
    moveOutLabel: 'Date de sortie souhaitée',
    durationLabel: 'Durée & Occupants',
    nightsWord: 'nuits',
    guestsWord: 'occupant(s)',
    monthlyRentLabel: 'Loyer mensuel (charges comprises)',
    depositLabel: 'Dépôt de garantie remboursable (1 mois)',
    statusRowLabel: 'Statut du dossier',
    phase2Title: 'Prochaines Étapes (Phases 2 & 3)',
    phase2Body:
      'Pour finaliser votre candidature, notre prochain e-mail précisera les pièces suivantes :',
    phase2Items: [
      'Pièce d’identité ou passeport en cours de validité',
      'Justificatif financier (fiche de paie, relevé bancaire personnel ou des parents, ou attestation travail/études)',
      'Une référence (ancien propriétaire ou membre de la famille)',
      'Appel vidéo optionnel avec notre équipe pour échanger sur le logement',
    ],
    phase3Note:
      'Contrat & Priorité : Après validation, vous signez le bail et nous le renvoyez ; nous le contresignons et vous réglez ensuite le 1er mois. Le jour de l’entrée, vous signez l’état des lieux et versez le dépôt d’1 mois. Priorité au premier contrat finalisé.',
    contactLine: 'Pour toute question, répondez à cet e-mail ou écrivez à',
    signOff: 'À très bientôt,',
    teamName: 'L’équipe Modo Stays',
    nonBlockingNote:
      'Note : l’envoi d’une demande ne bloque pas automatiquement le calendrier ; les dates sont bloquées après signature du contrat.',
  },
  it: {
    statusRequestLabel: 'Richiesta di Soggiorno Ricevuta',
    statusApprovedLabel: 'Soggiorno Approvato e Confermato',
    headerRequest: 'Riepilogo Richiesta',
    headerApproved: 'Conferma Soggiorno',
    greetingPrefix: 'Ciao',
    introRequest:
      'Grazie per aver inviato la tua richiesta di soggiorno medio-lungo termine con Modo Stays. Il nostro team sta esaminando il tuo profilo e ti invierà presto l’email dettagliata per i documenti della Fase 2.',
    introApproved:
      'Ottima notizia: la tua richiesta Modo Stays è stata approvata e le date risultano ora confermate sul nostro calendario.',
    summaryTitle: 'Riepilogo Appartamento',
    moveInLabel: 'Ingresso richiesto',
    moveOutLabel: 'Uscita richiesta',
    durationLabel: 'Durata & Ospiti',
    nightsWord: 'notti',
    guestsWord: 'ospite/i',
    monthlyRentLabel: 'Canone mensile (spese incluse)',
    depositLabel: 'Deposito cauzionale rimborsabile (1 mensilità)',
    statusRowLabel: 'Stato Richiesta',
    phase2Title: 'Prossimi Passaggi (Fasi 2 e 3)',
    phase2Body:
      'Nella prossima email ti chiederemo nel dettaglio i documenti previsti per completare la selezione:',
    phase2Items: [
      'Documento d’identità o passaporto valido',
      'Prova di solidità economica (busta paga, estratto conto tuo o dei genitori, oppure lettera di lavoro/studio)',
      'Una referenza (precedente proprietario o contatto familiare)',
      'Videochiamata facoltativa con il nostro team per qualsiasi domanda',
    ],
    phase3Note:
      'Contratto e Priorità: dopo l’approvazione ti inviamo il contratto da firmare e restituire; lo controfirmiamo e te lo rimandiamo, poi paghi il primo mese. Il giorno 1 firmi lo stato di fatto della casa e versi il deposito di 1 mensilità. Priorità a chi completa per primo.',
    contactLine: 'Per qualsiasi richiesta puoi rispondere a questa email o scriverci a',
    signOff: 'A presto,',
    teamName: 'Il team Modo Stays',
    nonBlockingNote:
      'Nota: questa richiesta non blocca ancora le date sul calendario pubblico; l’alloggio viene bloccato dall’Host alla firma del contratto.',
  },
};

export interface GeneratedEmail {
  subject: string;
  html: string;
  text: string;
}

export function generaEmailConferma(params: {
  booking: BookingRecord;
  suite: Suite;
  location?: SuiteLocation;
  lang?: AppLanguage;
}): GeneratedEmail {
  const { booking, suite, location } = params;
  const lang: AppLanguage = params.lang || booking.preferredLanguage || 'en';
  const copy = EMAIL_COPY[lang];
  const nights = calcolaNotti(booking.checkIn, booking.checkOut);
  const addressText = location
    ? `${location.address}, ${location.postalCity} (${location.city})`
    : suite.name;

  const isApproved = booking.paymentStatus === 'paid' || booking.paymentStatus === 'blocked';
  const statusLabel = isApproved ? copy.statusApprovedLabel : copy.statusRequestLabel;
  const headerSubtitle = isApproved ? copy.headerApproved : copy.headerRequest;
  const introText = isApproved ? copy.introApproved : copy.introRequest;

  const monthlyRate = booking.monthlyRateEur ?? suite.monthlyPriceEur ?? 900;
  const depositAmount =
    booking.depositEur ?? monthlyRate * Math.max(1, suite.depositMonths || 1);

  const subject = IMPOSTAZIONI_EMAIL.oggetto
    .replace('{statusLabel}', statusLabel)
    .replace('{suiteName}', suite.name)
    .replace('{bookingId}', booking.id);

  const checkInFmt = formatDateReadable(booking.checkIn, lang);
  const checkOutFmt = formatDateReadable(booking.checkOut, lang);

  const checklistHtml = copy.phase2Items
    .map((item) => `<li style="margin-bottom:6px;">${escapeHtml(item)}</li>`)
    .join('');

  const html = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF9F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C1A17;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF9F6;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E6E2DA;">
          <tr>
            <td style="padding:28px 32px;border-bottom:1px solid #E6E2DA;">
              <div style="font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:600;color:#1C1A17;">
                Modo Stays <span style="font-size:12px;font-weight:500;color:#666158;font-family:monospace;letter-spacing:0.06em;">· SINCE 2027</span>
              </div>
              <div style="font-size:12px;color:#666158;margin-top:4px;">
                ${escapeHtml(headerSubtitle)} · Ref. ${escapeHtml(booking.id)}
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 12px 0;font-family:Georgia,'Times New Roman',serif;font-size:25px;font-weight:500;color:#1C1A17;">
                ${escapeHtml(copy.greetingPrefix)} ${escapeHtml(booking.guestName)},
              </h1>
              <p style="margin:0 0 24px 0;font-size:14px;line-height:1.65;color:#4B4740;">
                ${escapeHtml(introText)}
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F3F1EC;border:1px solid #E6E2DA;margin-bottom:24px;">
                <tr>
                  <td style="padding:20px;">
                    <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#666158;">
                      ${escapeHtml(copy.summaryTitle)}
                    </div>
                    <div style="font-family:Georgia,'Times New Roman',serif;font-size:20px;color:#1C1A17;margin-top:4px;">
                      ${escapeHtml(suite.name)}
                    </div>
                    <div style="font-size:13px;color:#4B4740;margin-top:4px;">
                      ${escapeHtml(addressText)}
                    </div>

                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:16px;border-top:1px solid #DFDAD0;padding-top:12px;font-size:13px;">
                      <tr>
                        <td style="padding:5px 0;color:#666158;">${escapeHtml(copy.moveInLabel)}</td>
                        <td align="right" style="padding:5px 0;font-weight:600;color:#1C1A17;">${escapeHtml(checkInFmt)}</td>
                      </tr>
                      <tr>
                        <td style="padding:5px 0;color:#666158;">${escapeHtml(copy.moveOutLabel)}</td>
                        <td align="right" style="padding:5px 0;font-weight:600;color:#1C1A17;">${escapeHtml(checkOutFmt)}</td>
                      </tr>
                      <tr>
                        <td style="padding:5px 0;color:#666158;">${escapeHtml(copy.durationLabel)}</td>
                        <td align="right" style="padding:5px 0;color:#1C1A17;">${nights} ${escapeHtml(copy.nightsWord)} · ${booking.guestsCount} ${escapeHtml(copy.guestsWord)}</td>
                      </tr>
                      <tr>
                        <td style="padding:5px 0;color:#666158;">${escapeHtml(copy.statusRowLabel)}</td>
                        <td align="right" style="padding:5px 0;color:#2C3E35;font-weight:600;">${escapeHtml(statusLabel)}</td>
                      </tr>
                      <tr>
                        <td style="padding:10px 0 4px 0;border-top:1px solid #DFDAD0;font-weight:600;color:#1C1A17;">${escapeHtml(copy.monthlyRentLabel)}</td>
                        <td align="right" style="padding:10px 0 4px 0;border-top:1px solid #DFDAD0;font-size:16px;font-weight:700;color:#2C3E35;">€${monthlyRate}</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0 0 0;color:#666158;">${escapeHtml(copy.depositLabel)}</td>
                        <td align="right" style="padding:4px 0 0 0;font-weight:600;color:#1C1A17;">€${depositAmount}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <div style="padding:16px;border-left:3px solid #2C3E35;background-color:#FAF9F6;font-size:13px;line-height:1.6;color:#3D3A34;margin-bottom:20px;">
                <strong style="color:#1C1A17;">${escapeHtml(copy.phase2Title)}</strong>
                <p style="margin:6px 0 8px 0;">${escapeHtml(copy.phase2Body)}</p>
                <ul style="margin:0 0 10px 18px;padding:0;">
                  ${checklistHtml}
                </ul>
                <div style="font-size:12px;color:#4B4740;">
                  ${escapeHtml(copy.phase3Note)}
                </div>
              </div>

              ${
                !isApproved
                  ? `<p style="font-size:12px;color:#9A7B4F;margin:0 0 16px 0;">${escapeHtml(
                      copy.nonBlockingNote
                    )}</p>`
                  : ''
              }

              <p style="margin:0;font-size:13px;line-height:1.6;color:#4B4740;">
                ${escapeHtml(copy.contactLine)}
                <a href="mailto:${escapeHtml(IMPOSTAZIONI_EMAIL.emailContatto)}" style="color:#2C3E35;font-weight:600;">${escapeHtml(
                  IMPOSTAZIONI_EMAIL.emailContatto
                )}</a>.
              </p>
              <p style="margin:18px 0 0 0;font-size:13px;color:#1C1A17;">
                ${escapeHtml(copy.signOff)}<br/>
                <strong>${escapeHtml(copy.teamName)}</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#F3F1EC;border-top:1px solid #E6E2DA;font-size:11px;color:#666158;text-align:center;">
              ${escapeHtml(IMPOSTAZIONI_EMAIL.visionFooter)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `Modo Stays — ${statusLabel} (${booking.id})`,
    '',
    `${copy.greetingPrefix} ${booking.guestName},`,
    introText,
    '',
    `Apartment: ${suite.name}`,
    `Address: ${addressText}`,
    `${copy.moveInLabel}: ${checkInFmt}`,
    `${copy.moveOutLabel}: ${checkOutFmt}`,
    `${copy.durationLabel}: ${nights} ${copy.nightsWord} · ${booking.guestsCount} ${copy.guestsWord}`,
    `${copy.monthlyRentLabel}: €${monthlyRate}`,
    `${copy.depositLabel}: €${depositAmount}`,
    '',
    copy.phase2Title,
    ...copy.phase2Items.map((item) => `- ${item}`),
    '',
    copy.phase3Note,
    '',
    `Contact: ${IMPOSTAZIONI_EMAIL.emailContatto}`,
    copy.teamName,
  ].join('\n');

  return { subject, html, text };
}

export interface SendConfirmationEmailResult {
  sent: boolean;
  hostNotified?: boolean;
  provider?: 'gmail_webhook' | 'resend' | 'none';
  reason?: string;
  providerId?: string;
  recipient?: string;
  subject: string;
}

async function sendEmailViaConfiguredProvider(params: {
  gmailWebhookUrl?: string;
  gmailWebhookSecret?: string;
  resendApiKey?: string;
  fromEmail?: string;
  recipient: string;
  subject: string;
  html: string;
  text: string;
  hostEmail?: string;
  hostSubject?: string;
  hostText?: string;
}): Promise<SendConfirmationEmailResult> {
  const { recipient, subject, html, text } = params;
  const hostEmail = (params.hostEmail || '').trim();

  // 1) METODO SENZA DOMINIO: Google Apps Script / Gmail (gratis, invia a chiunque)
  const webhookUrl = (params.gmailWebhookUrl || '').trim();
  if (webhookUrl) {
    if (!webhookUrl.startsWith('https://')) {
      return {
        sent: false,
        provider: 'gmail_webhook',
        reason:
          'L’URL GMAIL_WEBHOOK_URL non inizia con https:// — controlla il valore inserito su Cloudflare.',
        recipient,
        subject,
      };
    }

    if (
      webhookUrl.includes('script.google.com') &&
      (webhookUrl.endsWith('/edit') ||
        !webhookUrl.includes('/macros/s/') ||
        !webhookUrl.includes('/exec'))
    ) {
      return {
        sent: false,
        provider: 'gmail_webhook',
        reason:
          'GMAIL_WEBHOOK_URL non è l’URL dell’App Web: deve contenere /macros/s/... e finire con /exec (non /edit).',
        recipient,
        subject,
      };
    }

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          secret: (params.gmailWebhookSecret || '').trim(),
          to: recipient,
          subject,
          html,
          text,
          senderName: 'Modo Stays',
          replyTo: IMPOSTAZIONI_EMAIL.emailContatto,
          hostEmail: hostEmail.includes('@') ? hostEmail : '',
          hostSubject: params.hostSubject || '',
          hostText: params.hostText || '',
        }),
      });

      const rawText = await response.text();
      let parsed: {
        ok?: boolean;
        error?: string;
        hostNotified?: boolean;
      } | null = null;
      try {
        parsed = JSON.parse(rawText) as {
          ok?: boolean;
          error?: string;
          hostNotified?: boolean;
        };
      } catch {
        parsed = null;
      }

      if (response.ok && parsed !== null && parsed.ok === true) {
        return {
          sent: true,
          provider: 'gmail_webhook',
          hostNotified: parsed.hostNotified ?? Boolean(hostEmail),
          recipient,
          subject,
        };
      }

      let diagnosticReason = parsed?.error || '';
      if (!diagnosticReason) {
        if (
          rawText.includes('accounts.google.com') ||
          rawText.includes('ServiceLogin') ||
          response.status === 401 ||
          response.status === 403
        ) {
          diagnosticReason =
            'Google Apps Script ha bloccato l’accesso: su script.google.com → Gestisci deployment imposta "Chi può accedere: Chiunque" (non "Solo io").';
        } else if (rawText.includes('Script function not found: doPost')) {
          diagnosticReason =
            'Funzione doPost non trovata su Google Apps Script: incolla il codice della Sezione 7, salva e crea un Nuovo deployment.';
        } else if (
          rawText.includes('Authorization is required') ||
          rawText.includes('autorizzazione')
        ) {
          diagnosticReason =
            'Manca l’autorizzazione Gmail su Google Apps Script: autorizza lo script su script.google.com e crea un Nuovo deployment.';
        } else if (rawText.trim().startsWith('<')) {
          const titleMatch = rawText.match(/<title[^>]*>([^<]+)<\/title>/i);
          const titleHint = titleMatch?.[1]?.trim();
          diagnosticReason = `Risposta HTML inattesa da Google Apps Script (HTTP ${response.status}${
            titleHint ? ` · ${titleHint}` : ''
          }). Verifica che GMAIL_WEBHOOK_URL finisca con /exec e che "Chi può accedere" sia "Chiunque".`;
        } else {
          diagnosticReason = `Errore Gmail Webhook HTTP ${response.status}${
            rawText ? `: ${rawText.slice(0, 140)}` : ''
          }`;
        }
      }

      return {
        sent: false,
        provider: 'gmail_webhook',
        reason: diagnosticReason,
        recipient,
        subject,
      };
    } catch (err) {
      return {
        sent: false,
        provider: 'gmail_webhook',
        reason: err instanceof Error ? err.message : 'Errore connessione Gmail',
        recipient,
        subject,
      };
    }
  }

  // 2) METODO CON DOMINIO PROPRIO: Resend API
  if (!params.resendApiKey) {
    return {
      sent: false,
      provider: 'none',
      reason: 'missing_api_key',
      recipient,
      subject,
    };
  }

  const from =
    (params.fromEmail || '').trim() || 'Modo Stays <onboarding@resend.dev>';
  const apiKey = params.resendApiKey.trim();

  let guestSent = false;
  let guestReason: string | undefined;
  let providerId: string | undefined;

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        reply_to: IMPOSTAZIONI_EMAIL.emailContatto,
        subject,
        html,
        text,
      }),
    });

    const data = (await response.json()) as {
      id?: string;
      message?: string;
      name?: string;
    };

    if (response.ok) {
      guestSent = true;
      providerId = data.id;
    } else {
      guestReason = data.message || data.name || `HTTP ${response.status}`;
    }
  } catch (err) {
    guestReason = err instanceof Error ? err.message : 'Errore rete email';
  }

  let hostNotified = false;
  if (hostEmail && hostEmail.includes('@') && params.hostSubject) {
    try {
      const hostRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [hostEmail],
          reply_to: recipient,
          subject: params.hostSubject,
          text: params.hostText || '',
        }),
      });
      hostNotified = hostRes.ok;
    } catch {
      hostNotified = false;
    }
  }

  return {
    sent: guestSent,
    hostNotified,
    provider: 'resend',
    reason: guestReason,
    providerId,
    recipient,
    subject,
  };
}

export async function inviaEmailConfermaResend(params: {
  gmailWebhookUrl?: string;
  gmailWebhookSecret?: string;
  resendApiKey?: string;
  fromEmail?: string;
  hostNotificationEmail?: string;
  booking: BookingRecord;
  suite: Suite;
  location?: SuiteLocation;
  lang?: AppLanguage;
}): Promise<SendConfirmationEmailResult> {
  const { booking, suite, location, lang } = params;
  const generated = generaEmailConferma({ booking, suite, location, lang });
  const recipient = booking.guestEmail?.trim();

  if (!recipient) {
    return {
      sent: false,
      provider: 'none',
      reason: 'missing_guest_email',
      subject: generated.subject,
    };
  }

  const hostEmail = (
    params.hostNotificationEmail ||
    IMPOSTAZIONI_EMAIL.emailNotificaHost ||
    ''
  ).trim();

  const monthlyRate = booking.monthlyRateEur ?? suite.monthlyPriceEur ?? 900;
  const depositAmount = booking.depositEur ?? monthlyRate * (suite.depositMonths || 1);
  const hostSubject = `[Modo Stays] ${
    booking.paymentStatus === 'requested' ? 'Nuova candidatura' : 'Soggiorno confermato'
  } — ${suite.name} (${booking.checkIn} / ${booking.checkOut})`;

  const hostText = [
    `Modo Stays — Aggiornamento richiesta affitto medio-lungo termine`,
    '',
    `Codice: ${booking.id}`,
    `Stato: ${booking.paymentStatus}`,
    `Suite: ${suite.name}`,
    `Ingresso: ${booking.checkIn}`,
    `Uscita: ${booking.checkOut}`,
    `Canone mensile (spese incluse): €${monthlyRate} + Deposito €${depositAmount}`,
    `Occupanti: ${booking.guestsCount}`,
    '',
    `Richiedente: ${booking.guestName}`,
    `Email: ${recipient}`,
    `Telefono: ${booking.guestPhone || 'Non indicato'}`,
    `Motivo soggiorno: ${booking.stayPurpose || 'Non specificato'}`,
    `Presentazione: ${booking.applicantBio || booking.notes || 'Nessuna'}`,
  ].join('\n');

  return sendEmailViaConfiguredProvider({
    gmailWebhookUrl: params.gmailWebhookUrl,
    gmailWebhookSecret: params.gmailWebhookSecret,
    resendApiKey: params.resendApiKey,
    fromEmail: params.fromEmail,
    recipient,
    subject: generated.subject,
    html: generated.html,
    text: generated.text,
    hostEmail,
    hostSubject,
    hostText,
  });
}

const AUTH_EMAIL_COPY: Record<
  AppLanguage,
  {
    registerSubject: string;
    loginSubject: string;
    registerTitle: string;
    loginTitle: string;
    registerIntro: string;
    loginIntro: string;
    tipsTitle: string;
    tipsBody: string;
    signOff: string;
  }
> = {
  en: {
    registerSubject: 'Modo Stays — Welcome & Account Confirmation',
    loginSubject: 'Modo Stays — Sign-In Confirmation',
    registerTitle: 'Welcome to Modo Stays',
    loginTitle: 'Sign-In Confirmed',
    registerIntro:
      'Your Modo Stays account is now active. You can now join the Nice and Milan city chats in Modo Community and submit mid-to-long term booking requests (minimum 1 month).',
    loginIntro:
      'You have signed in to your Modo Stays account. You can participate in the Nice and Milan community chats and submit apartment stay requests.',
    tipsTitle: 'What you can do now',
    tipsBody:
      'Check live monthly availability, ask questions in our Nice and Milan city chats, and submit your stay request whenever you are ready.',
    signOff: 'Warm regards,\nThe Modo Stays Team',
  },
  fr: {
    registerSubject: 'Modo Stays — Bienvenue & Confirmation de Compte',
    loginSubject: 'Modo Stays — Confirmation de Connexion',
    registerTitle: 'Bienvenue chez Modo Stays',
    loginTitle: 'Connexion Confirmée',
    registerIntro:
      'Votre compte Modo Stays est actif. Vous pouvez dès maintenant participer aux chats de Nice et Milan dans Modo Community et envoyer des demandes de location (min. 1 mois).',
    loginIntro:
      'Votre connexion à Modo Stays est confirmée. Vous pouvez écrire dans les chats de Nice et Milan et gérer vos demandes de logement.',
    tipsTitle: 'Vos prochaines étapes',
    tipsBody:
      'Consultez le calendrier mensuel en direct, échangez dans les chats par ville et envoyez votre candidature en quelques clics.',
    signOff: 'À très bientôt,\nL’équipe Modo Stays',
  },
  it: {
    registerSubject: 'Modo Stays — Benvenuto & Conferma Iscrizione',
    loginSubject: 'Modo Stays — Conferma di Accesso',
    registerTitle: 'Benvenuto in Modo Stays',
    loginTitle: 'Accesso Confermato',
    registerIntro:
      'Il tuo account Modo Stays è attivo. Da ora puoi accedere alle chat di Nizza e Milano nella Modo Community e inviare richieste di affitto medio-lungo termine (minimo 1 mese).',
    loginIntro:
      'Ti confermiamo l’accesso al tuo account Modo Stays. Puoi partecipare alle chat di Nizza e Milano e inviare richieste di soggiorno.',
    tipsTitle: 'Cosa puoi fare ora',
    tipsBody:
      'Controlla le date disponibili sul calendario, scrivi nelle chat cittadine di Nizza e Milano e invia la tua candidatura quando preferisci.',
    signOff: 'A presto,\nIl team Modo Stays',
  },
};

export function generaEmailAccessoMember(params: {
  name: string;
  email: string;
  eventType: 'register' | 'login';
  lang?: AppLanguage;
}): GeneratedEmail {
  const lang: AppLanguage = params.lang === 'fr' || params.lang === 'it' ? params.lang : 'en';
  const copy = AUTH_EMAIL_COPY[lang];
  const isRegister = params.eventType === 'register';
  const subject = isRegister ? copy.registerSubject : copy.loginSubject;
  const heading = isRegister ? copy.registerTitle : copy.loginTitle;
  const intro = isRegister ? copy.registerIntro : copy.loginIntro;
  const safeName = escapeHtml(params.name || 'Member');
  const safeEmail = escapeHtml(params.email);
  const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';

  const html = `<!doctype html>
<html lang="${lang}">
<head><meta charset="UTF-8" /><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background-color:#FAF9F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C1A17;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF9F6;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="580" cellspacing="0" cellpadding="0" style="max-width:580px;width:100%;background-color:#FFFFFF;border:1px solid #E6E2DA;">
          <tr>
            <td style="padding:24px 28px;border-bottom:1px solid #E6E2DA;">
              <div style="font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:600;color:#1C1A17;">Modo Stays <span style="font-size:12px;font-weight:500;color:#666158;font-family:monospace;letter-spacing:0.06em;">· SINCE 2027</span></div>
              <div style="font-size:12px;color:#666158;margin-top:4px;">${escapeHtml(IMPOSTAZIONI_EMAIL.visionFooter)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 12px 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:500;color:#1C1A17;">${escapeHtml(heading)}, ${safeName}</h1>
              <p style="margin:0 0 18px 0;font-size:14px;line-height:1.65;color:#4B4740;">${escapeHtml(intro)}</p>
              <div style="padding:14px 16px;background-color:#F3F1EC;border:1px solid #E6E2DA;font-size:12px;color:#3D3A34;margin-bottom:18px;">
                <div><strong>Email:</strong> ${safeEmail}</div>
                <div style="margin-top:4px;"><strong>Time:</strong> ${escapeHtml(timestamp)}</div>
              </div>
              <div style="padding:14px 16px;border-left:3px solid #2C3E35;background-color:#FAF9F6;font-size:13px;line-height:1.6;color:#3D3A34;">
                <strong style="color:#1C1A17;">${escapeHtml(copy.tipsTitle)}</strong>
                <p style="margin:6px 0 0 0;">${escapeHtml(copy.tipsBody)}</p>
              </div>
              <p style="margin:20px 0 0 0;font-size:13px;line-height:1.6;color:#1C1A17;white-space:pre-line;">${escapeHtml(copy.signOff)}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `${heading}, ${params.name}\n\n${intro}\n\nEmail: ${params.email}\nTime: ${timestamp}\n\n${copy.tipsTitle}: ${copy.tipsBody}\n\n${copy.signOff}`;
  return { subject, html, text };
}

export async function inviaEmailAccessoMember(params: {
  gmailWebhookUrl?: string;
  gmailWebhookSecret?: string;
  resendApiKey?: string;
  fromEmail?: string;
  hostNotificationEmail?: string;
  name: string;
  email: string;
  eventType: 'register' | 'login';
  lang?: AppLanguage;
}): Promise<SendConfirmationEmailResult> {
  const recipient = (params.email || '').trim();
  const generated = generaEmailAccessoMember({
    name: params.name,
    email: recipient,
    eventType: params.eventType,
    lang: params.lang,
  });

  if (!recipient) {
    return {
      sent: false,
      provider: 'none',
      reason: 'missing_member_email',
      subject: generated.subject,
    };
  }

  const hostEmail =
    params.eventType === 'register'
      ? (params.hostNotificationEmail || IMPOSTAZIONI_EMAIL.emailNotificaHost || '').trim()
      : '';

  return sendEmailViaConfiguredProvider({
    gmailWebhookUrl: params.gmailWebhookUrl,
    gmailWebhookSecret: params.gmailWebhookSecret,
    resendApiKey: params.resendApiKey,
    fromEmail: params.fromEmail,
    recipient,
    subject: generated.subject,
    html: generated.html,
    text: generated.text,
    hostEmail,
    hostSubject: `[Modo Stays] Nuovo iscritto Community: ${params.name}`,
    hostText: `Nuova registrazione su Modo Stays Community:\nNome: ${params.name}\nEmail: ${recipient}`,
  });
}
