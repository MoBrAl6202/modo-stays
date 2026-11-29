import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Globe, Link2, MapPin, QrCode, Wifi } from 'lucide-react';
import { BRAND_INFO } from '../CONTENUTI_ALLOGGI';
import type { Suite } from '../types';

type QrPreset = 'site' | 'wifi' | 'custom';

interface QrStanzaGeneratorProps {
  suites: Suite[];
  baseUrl: string;
  mapEmbedUrl?: string;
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

export function QrStanzaGenerator({
  suites,
  baseUrl,
  mapEmbedUrl,
}: QrStanzaGeneratorProps) {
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
  const [cardTitle, setCardTitle] = useState('Prenota il Tuo Prossimo Soggiorno');
  const [cardNote, setCardNote] = useState(
    'Inquadra il codice QR per aprire il sito ufficiale Modo Stays e prenotare in qualsiasi nostra destinazione.'
  );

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
      setCardTitle('Prenota il Tuo Prossimo Soggiorno');
      setCardNote(
        'Inquadra il codice QR per aprire il sito ufficiale Modo Stays e prenotare in qualsiasi nostra destinazione.'
      );
      setSiteUrlInput(mainSiteUrl);
    } else if (next === 'wifi') {
      setCardTitle('Connettiti al Wi-Fi');
      setCardNote(
        'Inquadra il codice QR con la fotocamera dello smartphone per collegarti subito alla rete dell’appartamento.'
      );
    } else {
      setCardTitle('Consigli & Mappa del Quartiere');
      setCardNote(
        'Inquadra il codice QR per aprire la nostra selezione di luoghi consigliati nei dintorni.'
      );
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

  useEffect(() => {
    let cancelled = false;
    async function generate() {
      if (!qrPayload) {
        setQrDataUrl('');
        setQrError('Inserisci un link o il nome della rete Wi-Fi per generare il QR.');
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
          setQrError('Impossibile generare il codice QR con questi caratteri.');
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
    link.download = `modo-stays-qr-${preset}-${activeSuite?.slug || 'sito'}.png`;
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

      // Fondo crema Modo Stays
      ctx.fillStyle = '#FAF9F6';
      ctx.fillRect(0, 0, width, height);

      // Cornice sottile esterna
      ctx.strokeStyle = '#D8D3C8';
      ctx.lineWidth = 4;
      ctx.strokeRect(56, 56, width - 112, height - 112);

      // Intestazione brand
      ctx.fillStyle = '#1C1A17';
      ctx.textAlign = 'center';
      ctx.font = '600 54px Georgia, "Times New Roman", serif';
      ctx.fillText(BRAND_INFO.nome, width / 2, 165);

      ctx.fillStyle = '#666158';
      ctx.font = '500 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(activeSuite?.name || 'Modo Stays', width / 2, 214);

      // Linea divisoria
      ctx.strokeStyle = '#E6E2DA';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(220, 254);
      ctx.lineTo(width - 220, 254);
      ctx.stroke();

      // Titolo Cartoncino
      ctx.fillStyle = '#1C1A17';
      ctx.font = '500 50px Georgia, "Times New Roman", serif';
      const titleLines = wrapCanvasText(ctx, cardTitle || 'Benvenuti', width - 220);
      let yCursor = 344;
      for (const line of titleLines.slice(0, 2)) {
        ctx.fillText(line, width / 2, yCursor);
        yCursor += 62;
      }

      // Riquadro bianco dietro il QR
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

      // Testo istruzioni sotto il QR
      let textY = qrBoxY + qrBoxSize + 72;
      ctx.fillStyle = '#4B4740';
      ctx.font = '400 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const noteLines = wrapCanvasText(ctx, cardNote || '', width - 240);
      for (const line of noteLines.slice(0, 3)) {
        ctx.fillText(line, width / 2, textY);
        textY += 42;
      }

      // Credenziali in chiaro per Wi-Fi o URL sito principale
      if (preset === 'wifi') {
        textY += 28;
        ctx.fillStyle = '#2C3E35';
        ctx.font = '600 26px "Courier New", monospace';
        ctx.fillText(`Rete: ${wifiSsid.trim() || 'ModoStays'}`, width / 2, textY);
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

      // Footer
      ctx.fillStyle = '#666158';
      ctx.font = 'italic 22px Georgia, "Times New Roman", serif';
      ctx.fillText(BRAND_INFO.vision, width / 2, height - 98);

      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `modo-stays-cartoncino-${preset}-${activeSuite?.slug || 'sito'}.png`;
      link.click();
    } finally {
      setDownloadingCard(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-6 bg-[#F3F1EC] border border-[#E6E2DA]">
        <h2 className="font-serif text-2xl font-medium text-[#1C1A17]">
          Generatore QR Code da Lasciare in Stanza
        </h2>
        <p className="text-sm text-[#4B4740] mt-2 leading-relaxed max-w-4xl">
          Crea in un attimo i codici QR da stampare su un cartoncino o incorniciare in appartamento: il QR principale porta direttamente alla <strong>pagina iniziale del sito Modo Stays</strong> così l’ospite può esplorare e prenotare in qualsiasi destinazione, oppure puoi creare il QR per il <strong>Wi-Fi</strong> e per la tua <strong>Google My Maps</strong>.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Colonna Sinistra: Controlli */}
        <div className="lg:col-span-7 border border-[#E6E2DA] bg-[#FFFFFF] p-6 space-y-6">
          <div>
            <label className="block text-xs font-medium text-[#4B4740] mb-1.5">
              Intestazione Appartamento sul Cartoncino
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
              Tipo di QR Code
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
                Sito Principale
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
                Wi-Fi Casa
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
                Mappa / Link
              </button>
            </div>
          </div>

          {preset === 'site' && (
            <div className="space-y-2 pt-2 border-t border-[#E6E2DA]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-medium text-[#4B4740]">
                  Pagina Principale del Sito (per prenotare in tutte le destinazioni)
                </label>
                <button
                  type="button"
                  onClick={() => setSiteUrlInput(mainSiteUrl)}
                  className="text-xs font-medium text-[#2C3E35] hover:underline cursor-pointer"
                >
                  Ripristina home sito
                </button>
              </div>
              <input
                type="url"
                value={siteUrlInput}
                onChange={(e) => setSiteUrlInput(e.target.value)}
                placeholder="https://modo-stays.pages.dev/"
                className="w-full px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-[#D8D3C8]"
              />
            </div>
          )}

          {preset === 'wifi' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#E6E2DA]">
              <div>
                <label className="block text-xs font-medium text-[#4B4740] mb-1">
                  Nome Rete Wi-Fi (SSID)
                </label>
                <input
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  placeholder="Es. ModoStays_5G"
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B4740] mb-1">
                  Password Wi-Fi
                </label>
                <input
                  type="text"
                  disabled={wifiSecurity === 'nopass'}
                  value={wifiPassword}
                  onChange={(e) => setWifiPassword(e.target.value)}
                  placeholder="Password router"
                  className="w-full px-3 py-2 text-sm font-mono bg-[#FAF9F6] border border-[#D8D3C8] disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B4740] mb-1">
                  Protezione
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
                  <option value="nopass">Rete aperta (senza password)</option>
                </select>
              </div>
            </div>
          )}

          {preset === 'custom' && (
            <div className="space-y-2.5 pt-2 border-t border-[#E6E2DA]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-medium text-[#4B4740]">
                  Indirizzo web (URL) aperto dal QR Code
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
                  Inserisci link Google My Maps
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
                Titolo sul cartoncino da stampare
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
                Testo sotto il QR Code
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
              {downloadingCard
                ? 'Preparazione cartoncino...'
                : 'Scarica Cartoncino da Stampare (.png)'}
            </button>

            <button
              type="button"
              disabled={!qrDataUrl}
              onClick={handleDownloadPlainQr}
              className="inline-flex items-center gap-2 px-4 py-3 border border-[#D8D3C8] bg-[#FFFFFF] text-[#1C1A17] text-xs font-medium hover:bg-[#F3F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <QrCode className="w-4 h-4" />
              Scarica Solo QR (.png)
            </button>
          </div>
        </div>

        {/* Colonna Destra: Anteprima Cartoncino da Camera */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="w-full max-w-sm border border-[#D8D3C8] bg-[#FAF9F6] p-8 text-center space-y-5">
            <div>
              <div className="font-serif text-2xl font-semibold text-[#1C1A17]">
                {BRAND_INFO.nome}
              </div>
              <div className="text-xs text-[#666158] mt-1">
                {activeSuite?.name || 'Modo Stays'}
              </div>
            </div>

            <div className="border-t border-[#E6E2DA] pt-5">
              <h3 className="font-serif text-xl font-medium text-[#1C1A17]">
                {cardTitle || 'Benvenuti'}
              </h3>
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
                <span className="text-xs text-[#666158]">Generazione QR...</span>
              )}
            </div>

            <p className="text-xs text-[#4B4740] leading-relaxed">{cardNote}</p>

            {preset === 'wifi' && (
              <div className="pt-3 border-t border-[#E6E2DA] text-xs font-mono text-[#2C3E35] space-y-1">
                <div>Rete: {wifiSsid.trim() || 'ModoStays'}</div>
                {wifiSecurity !== 'nopass' && wifiPassword.trim() && (
                  <div>Password: {wifiPassword.trim()}</div>
                )}
              </div>
            )}

            {preset === 'site' && qrPayload && (
              <div className="pt-3 border-t border-[#E6E2DA] text-[11px] font-mono text-[#666158] break-all">
                {qrPayload}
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
