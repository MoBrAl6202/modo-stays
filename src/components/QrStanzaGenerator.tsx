import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Globe, Link2, MapPin, QrCode, Wifi } from 'lucide-react';
import { BRAND_INFO } from '../CONTENUTI_ALLOGGI';
import type { AppLanguage, Suite } from '../types';

type QrPreset = 'site' | 'wifi' | 'custom';

interface QrStanzaGeneratorProps {
  suites: Suite[];
  baseUrl: string;
  mapEmbedUrl?: string;
  lang?: AppLanguage;
}

function escapeWifiField(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

function toShareableMapUrl(embedUrl: string): string {
  if (!embedUrl) return '';
  if (embedUrl.includes('/maps/d/embed')) {
    return embedUrl.replace('/maps/d/embed', '/maps/d/viewer');
  }
  return embedUrl;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

const QR_COPY: Record<
  AppLanguage,
  {
    title: string;
    subtitle: string;
    suiteLabel: string;
    qrType: string;
    presetSite: string;
    presetWifi: string;
    presetCustom: string;
    siteUrlLabel: string;
    restoreHome: string;
    wifiSsid: string;
    wifiPass: string;
    wifiSec: string;
    cardTitleLabel: string;
    cardNoteLabel: string;
    downloadCard: string;
    downloadQrOnly: string;
    defaultSiteTitle: string;
    defaultSiteNote: string;
    defaultWifiTitle: string;
    defaultWifiNote: string;
    defaultMapTitle: string;
    defaultMapNote: string;
  }
> = {
  en: {
    title: 'In-Room QR Code Generator',
    subtitle:
      'Create printable room cards in seconds. The default QR points directly to the Modo Stays homepage so guests and visitors can explore every apartment and join the Modo Community.',
    suiteLabel: 'Apartment Header on Card',
    qrType: 'QR Code Type',
    presetSite: 'Main Website',
    presetWifi: 'Apartment Wi-Fi',
    presetCustom: 'Map / Custom Link',
    siteUrlLabel: 'Main Website URL',
    restoreHome: 'Reset to homepage',
    wifiSsid: 'Wi-Fi Network (SSID)',
    wifiPass: 'Wi-Fi Password',
    wifiSec: 'Security',
    cardTitleLabel: 'Card Headline',
    cardNoteLabel: 'Text below QR Code',
    downloadCard: 'Download Printable Card (.png)',
    downloadQrOnly: 'Download QR Only (.png)',
    defaultSiteTitle: 'Explore Modo Stays & Community',
    defaultSiteNote:
      'Scan to open the official Modo Stays homepage, explore all apartments and connect with our community.',
    defaultWifiTitle: 'Connect to Apartment Wi-Fi',
    defaultWifiNote:
      'Scan this QR code with your phone camera to join the apartment fiber Wi-Fi automatically.',
    defaultMapTitle: 'Neighborhood Map & Recommendations',
    defaultMapNote:
      'Scan to open our curated Modo Stays neighborhood map.',
  },
  fr: {
    title: 'Générateur de QR Code pour l’Appartement',
    subtitle:
      'Créez une carte imprimable pour vos locataires. Par défaut, le QR pointe vers la page d’accueil de Modo Stays.',
    suiteLabel: 'Nom du logement sur la carte',
    qrType: 'Type de QR Code',
    presetSite: 'Site Principal',
    presetWifi: 'Wi-Fi Appartement',
    presetCustom: 'Carte / Lien',
    siteUrlLabel: 'URL du site principal',
    restoreHome: 'Réinitialiser accueil',
    wifiSsid: 'Nom du réseau Wi-Fi (SSID)',
    wifiPass: 'Mot de passe Wi-Fi',
    wifiSec: 'Sécurité',
    cardTitleLabel: 'Titre sur la carte',
    cardNoteLabel: 'Texte sous le QR Code',
    downloadCard: 'Télécharger la Carte (.png)',
    downloadQrOnly: 'QR Seul (.png)',
    defaultSiteTitle: 'Découvrir Modo Stays & Community',
    defaultSiteNote:
      'Scannez ce QR pour ouvrir la page principale Modo Stays et découvrir nos logements.',
    defaultWifiTitle: 'Connexion Wi-Fi Fibre',
    defaultWifiNote:
      'Scannez ce QR avec votre téléphone pour vous connecter au Wi-Fi.',
    defaultMapTitle: 'Carte du Quartier',
    defaultMapNote: 'Scannez pour ouvrir nos bonnes adresses autour de vous.',
  },
  it: {
    title: 'Generatore QR Code da Lasciare in Stanza',
    subtitle:
      'Crea il cartoncino da stampare in casa: il QR principale rimanda alla homepage del sito Modo Stays così chiunque può vedere le destinazioni ed entrare nella Modo Community.',
    suiteLabel: 'Intestazione Appartamento sul Cartoncino',
    qrType: 'Tipo di QR Code',
    presetSite: 'Sito Principale',
    presetWifi: 'Wi-Fi Casa',
    presetCustom: 'Mappa / Link',
    siteUrlLabel: 'Pagina Principale del Sito',
    restoreHome: 'Ripristina home sito',
    wifiSsid: 'Nome Rete Wi-Fi (SSID)',
    wifiPass: 'Password Wi-Fi',
    wifiSec: 'Protezione',
    cardTitleLabel: 'Titolo sul cartoncino',
    cardNoteLabel: 'Testo sotto il QR Code',
    downloadCard: 'Scarica Cartoncino da Stampare (.png)',
    downloadQrOnly: 'Scarica Solo QR (.png)',
    defaultSiteTitle: 'Modo Stays & Community',
    defaultSiteNote:
      'Inquadra il codice QR per aprire il sito ufficiale Modo Stays, vedere gli alloggi e accedere alla community.',
    defaultWifiTitle: 'Connettiti al Wi-Fi',
    defaultWifiNote:
      'Inquadra il codice QR con la fotocamera per collegarti subito al Wi-Fi dell’appartamento.',
    defaultMapTitle: 'Consigli & Mappa del Quartiere',
    defaultMapNote: 'Inquadra il codice QR per aprire la mappa dei luoghi consigliati.',
  },
};

export function QrStanzaGenerator({
  suites,
  baseUrl,
  mapEmbedUrl,
  lang = 'en',
}: QrStanzaGeneratorProps) {
  const copy = QR_COPY[lang];
  const mainSiteUrl = useMemo(() => {
    const cleanBase = (baseUrl || '').replace(/\/+$/, '');
    return cleanBase ? `${cleanBase}/` : 'https://modo-stays.pages.dev/';
  }, [baseUrl]);

  const [selectedSuiteId, setSelectedSuiteId] = useState<string>(
    () => suites[0]?.id || 'carlone-lumiere'
  );
  const [preset, setPreset] = useState<QrPreset>('site');

  const [wifiSsid, setWifiSsid] = useState('ModoStays_Guest');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiSecurity, setWifiSecurity] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');

  const [siteUrlInput, setSiteUrlInput] = useState<string>(mainSiteUrl);
  const [customUrl, setCustomUrl] = useState('');
  const [cardTitle, setCardTitle] = useState(copy.defaultSiteTitle);
  const [cardNote, setCardNote] = useState(copy.defaultSiteNote);

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string>('');
  const [downloadingCard, setDownloadingCard] = useState(false);

  useEffect(() => {
    setSiteUrlInput(mainSiteUrl);
  }, [mainSiteUrl]);

  const activeSuite = useMemo(
    () => suites.find((s) => s.id === selectedSuiteId) || suites[0],
    [suites, selectedSuiteId]
  );

  const handleSelectPreset = (next: QrPreset) => {
    setPreset(next);
    if (next === 'site') {
      setCardTitle(copy.defaultSiteTitle);
      setCardNote(copy.defaultSiteNote);
      setSiteUrlInput(mainSiteUrl);
    } else if (next === 'wifi') {
      setCardTitle(copy.defaultWifiTitle);
      setCardNote(copy.defaultWifiNote);
    } else {
      setCardTitle(copy.defaultMapTitle);
      setCardNote(copy.defaultMapNote);
      if (!customUrl) {
        setCustomUrl(toShareableMapUrl(mapEmbedUrl || BRAND_INFO.mappaMyMapsUrl));
      }
    }
  };

  const qrPayload = useMemo(() => {
    if (preset === 'site') {
      return (siteUrlInput || mainSiteUrl).trim();
    }
    if (preset === 'wifi') {
      const ssid = escapeWifiField(wifiSsid.trim() || 'ModoStays');
      const pass =
        wifiSecurity === 'nopass' ? '' : escapeWifiField(wifiPassword);
      return `WIFI:T:${wifiSecurity};S:${ssid};P:${pass};;`;
    }
    return customUrl.trim();
  }, [preset, siteUrlInput, mainSiteUrl, wifiSsid, wifiPassword, wifiSecurity, customUrl]);

  const clickableHttpUrl = useMemo(() => {
    const trimmed = qrPayload.trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : null;
  }, [qrPayload]);

  useEffect(() => {
    let cancelled = false;
    async function generate() {
      if (!qrPayload) {
        setQrDataUrl('');
        setQrError('Enter a valid URL or Wi-Fi network.');
        return;
      }
      try {
        setQrError('');
        const url = await QRCode.toDataURL(qrPayload, {
          width: 720,
          margin: 2,
          errorCorrectionLevel: 'M',
          color: {
            dark: '#1C1A17',
            light: '#FFFFFF',
          },
        });
        if (!cancelled) {
          setQrDataUrl(url);
        }
      } catch {
        if (!cancelled) {
          setQrError('Unable to generate QR code.');
        }
      }
    }
    generate();
    return () => {
      cancelled = true;
    };
  }, [qrPayload]);

  const handleDownloadPlainQr = async () => {
    if (!qrPayload) return;
    const pngUrl = await QRCode.toDataURL(qrPayload, {
      width: 1000,
      margin: 3,
      errorCorrectionLevel: 'H',
      color: { dark: '#1C1A17', light: '#FFFFFF' },
    });
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `modo-stays-qr-${preset}-${activeSuite?.slug || 'site'}.png`;
    link.click();
  };

  const handleDownloadPrintableCard = async () => {
    if (!qrPayload) return;
    setDownloadingCard(true);
    try {
      const qrHighRes = await QRCode.toDataURL(qrPayload, {
        width: 760,
        margin: 2,
        errorCorrectionLevel: 'H',
        color: { dark: '#1C1A17', light: '#FFFFFF' },
      });

      const qrImg = new Image();
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error('QR image load error'));
        qrImg.src = qrHighRes;
      });

      const width = 1200;
      const height = 1600;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#FAF9F6';
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = '#D8D3C8';
      ctx.lineWidth = 4;
      ctx.strokeRect(56, 56, width - 112, height - 112);

      ctx.fillStyle = '#1C1A17';
      ctx.textAlign = 'center';
      ctx.font = '600 54px Georgia, "Times New Roman", serif';
      ctx.fillText(`${BRAND_INFO.nome} · ${BRAND_INFO.sinceLabel}`, width / 2, 165);

      ctx.fillStyle = '#666158';
      ctx.font = '500 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(activeSuite?.name || 'Modo Stays', width / 2, 214);

      ctx.strokeStyle = '#E6E2DA';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(220, 254);
      ctx.lineTo(width - 220, 254);
      ctx.stroke();

      ctx.fillStyle = '#1C1A17';
      ctx.font = '500 48px Georgia, "Times New Roman", serif';
      const titleLines = wrapCanvasText(ctx, cardTitle || 'Modo Stays', width - 220);
      let yCursor = 344;
      for (const line of titleLines.slice(0, 2)) {
        ctx.fillText(line, width / 2, yCursor);
        yCursor += 60;
      }

      const qrBoxSize = 620;
      const qrBoxX = (width - qrBoxSize) / 2;
      const qrBoxY = yCursor + 34;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);
      ctx.strokeStyle = '#E6E2DA';
      ctx.lineWidth = 3;
      ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize);

      const qrPad = 36;
      ctx.drawImage(
        qrImg,
        qrBoxX + qrPad,
        qrBoxY + qrPad,
        qrBoxSize - qrPad * 2,
        qrBoxSize - qrPad * 2
      );

      let textY = qrBoxY + qrBoxSize + 72;
      ctx.fillStyle = '#4B4740';
      ctx.font = '400 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const noteLines = wrapCanvasText(ctx, cardNote || '', width - 240);
      for (const line of noteLines.slice(0, 3)) {
        ctx.fillText(line, width / 2, textY);
        textY += 42;
      }

      if (preset === 'wifi') {
        textY += 28;
        ctx.fillStyle = '#2C3E35';
        ctx.font = '600 26px "Courier New", monospace';
        ctx.fillText(`Wi-Fi: ${wifiSsid.trim() || 'ModoStays'}`, width / 2, textY);
        if (wifiSecurity !== 'nopass' && wifiPassword.trim()) {
          textY += 40;
          ctx.fillText(`Password: ${wifiPassword.trim()}`, width / 2, textY);
        }
      } else if (qrPayload.startsWith('http')) {
        textY += 26;
        ctx.fillStyle = '#666158';
        ctx.font = '400 22px "Courier New", monospace';
        const shortUrl =
          qrPayload.length > 52 ? `${qrPayload.slice(0, 49)}...` : qrPayload;
        ctx.fillText(shortUrl, width / 2, textY);
      }

      ctx.fillStyle = '#666158';
      ctx.font = 'italic 22px Georgia, "Times New Roman", serif';
      ctx.fillText(BRAND_INFO.vision, width / 2, height - 98);

      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `modo-stays-card-${preset}-${activeSuite?.slug || 'site'}.png`;
      link.click();
    } finally {
      setDownloadingCard(false);
    }
  };

  return (
    <div className="space-y-6 border-t border-[#E6E2DA] pt-8">
      <div className="p-6 bg-[#F3F1EC] border border-[#E6E2DA]">
        <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">{copy.title}</h3>
        <p className="text-sm text-[#4B4740] mt-2 leading-relaxed max-w-4xl">
          {copy.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 border border-[#E6E2DA] bg-[#FFFFFF] p-6 space-y-6">
          <div>
            <label className="block text-xs font-medium text-[#4B4740] mb-1.5">
              {copy.suiteLabel}
            </label>
            <select
              value={selectedSuiteId}
              onChange={(e) => setSelectedSuiteId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8D3C8] text-[#1C1A17]"
            >
              {suites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="text-xs font-medium text-[#4B4740] mb-2">
              {copy.qrType}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1 bg-[#F3F1EC] border border-[#E6E2DA]">
              <button
                type="button"
                onClick={() => handleSelectPreset('site')}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preset === 'site'
                    ? 'bg-[#FFFFFF] text-[#1C1A17]'
                    : 'text-[#666158] hover:text-[#1C1A17]'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                {copy.presetSite}
              </button>
              <button
                type="button"
                onClick={() => handleSelectPreset('wifi')}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preset === 'wifi'
                    ? 'bg-[#FFFFFF] text-[#1C1A17]'
                    : 'text-[#666158] hover:text-[#1C1A17]'
                }`}
              >
                <Wifi className="w-3.5 h-3.5" />
                {copy.presetWifi}
              </button>
              <button
                type="button"
                onClick={() => handleSelectPreset('custom')}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preset === 'custom'
                    ? 'bg-[#FFFFFF] text-[#1C1A17]'
                    : 'text-[#666158] hover:text-[#1C1A17]'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                {copy.presetCustom}
              </button>
            </div>
          </div>

          {preset === 'site' && (
            <div className="space-y-2 pt-2 border-t border-[#E6E2DA]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-medium text-[#4B4740]">
                  {copy.siteUrlLabel}
                </label>
                <button
                  type="button"
                  onClick={() => setSiteUrlInput(mainSiteUrl)}
                  className="text-xs font-medium text-[#2C3E35] hover:underline cursor-pointer"
                >
                  {copy.restoreHome}
                </button>
              </div>
              <input
                type="url"
                value={siteUrlInput}
                onChange={(e) => setSiteUrlInput(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-[#D8D3C8]"
              />
            </div>
          )}

          {preset === 'wifi' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#E6E2DA]">
              <div>
                <label className="block text-xs font-medium text-[#4B4740] mb-1">
                  {copy.wifiSsid}
                </label>
                <input
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B4740] mb-1">
                  {copy.wifiPass}
                </label>
                <input
                  type="text"
                  disabled={wifiSecurity === 'nopass'}
                  value={wifiPassword}
                  onChange={(e) => setWifiPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#FAF9F6] border border-[#D8D3C8] disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B4740] mb-1">
                  {copy.wifiSec}
                </label>
                <select
                  value={wifiSecurity}
                  onChange={(e) =>
                    setWifiSecurity(e.target.value as 'WPA' | 'WEP' | 'nopass')
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8]"
                >
                  <option value="WPA">WPA / WPA2 / WPA3</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">Open</option>
                </select>
              </div>
            </div>
          )}

          {preset === 'custom' && (
            <div className="space-y-2.5 pt-2 border-t border-[#E6E2DA]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-medium text-[#4B4740]">
                  URL
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setCustomUrl(
                      toShareableMapUrl(mapEmbedUrl || BRAND_INFO.mappaMyMapsUrl)
                    )
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2C3E35] hover:underline cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Google My Maps
                </button>
              </div>
              <input
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-[#D8D3C8]"
              />
            </div>
          )}

          <div className="space-y-3 pt-2 border-t border-[#E6E2DA]">
            <div>
              <label className="block text-xs font-medium text-[#4B4740] mb-1">
                {copy.cardTitleLabel}
              </label>
              <input
                type="text"
                value={cardTitle}
                onChange={(e) => setCardTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B4740] mb-1">
                {copy.cardNoteLabel}
              </label>
              <textarea
                rows={2}
                value={cardNote}
                onChange={(e) => setCardNote(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={!qrDataUrl || downloadingCard}
              onClick={handleDownloadPrintableCard}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {copy.downloadCard}
            </button>

            <button
              type="button"
              disabled={!qrDataUrl}
              onClick={handleDownloadPlainQr}
              className="inline-flex items-center gap-2 px-4 py-3 border border-[#D8D3C8] bg-[#FFFFFF] text-[#1C1A17] text-xs font-medium hover:bg-[#F3F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <QrCode className="w-4 h-4" />
              {copy.downloadQrOnly}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 flex justify-center">
          <div className="w-full max-w-sm border border-[#D8D3C8] bg-[#FAF9F6] p-8 text-center space-y-5">
            <div>
              <div className="font-serif text-2xl font-semibold text-[#1C1A17]">
                {BRAND_INFO.nome}
              </div>
              <div className="text-[11px] font-mono uppercase tracking-widest text-[#666158] mt-0.5">
                {BRAND_INFO.sinceLabel}
              </div>
              <div className="text-xs text-[#666158] mt-1.5">
                {activeSuite?.name || 'Modo Stays'}
              </div>
            </div>

            <div className="border-t border-[#E6E2DA] pt-5">
              <h4 className="font-serif text-xl font-medium text-[#1C1A17]">
                {cardTitle || 'Modo Stays'}
              </h4>
            </div>

            <div className="mx-auto w-56 h-56 bg-[#FFFFFF] border border-[#E6E2DA] p-3 flex items-center justify-center">
              {qrError ? (
                <p className="text-xs text-[#8E3528] px-3">{qrError}</p>
              ) : qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Code ${cardTitle}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-xs text-[#666158]">...</span>
              )}
            </div>

            <p className="text-xs text-[#4B4740] leading-relaxed">{cardNote}</p>

            {preset === 'wifi' && (
              <div className="pt-3 border-t border-[#E6E2DA] text-xs font-mono text-[#2C3E35] space-y-1">
                <div>Wi-Fi: {wifiSsid.trim() || 'ModoStays'}</div>
                {wifiSecurity !== 'nopass' && wifiPassword.trim() && (
                  <div>Password: {wifiPassword.trim()}</div>
                )}
              </div>
            )}

            {clickableHttpUrl && (
              <div className="pt-3 border-t border-[#E6E2DA] text-[11px] font-mono break-all">
                <a
                  href={clickableHttpUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 text-[#2C3E35] font-medium underline underline-offset-4 hover:text-[#1A2620]"
                >
                  <Link2 className="w-3 h-3 shrink-0" />
                  <span>{clickableHttpUrl}</span>
                </a>
              </div>
            )}

            <div className="pt-2 text-[11px] font-serif italic text-[#666158]">
              {BRAND_INFO.vision}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
