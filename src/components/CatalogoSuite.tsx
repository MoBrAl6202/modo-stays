import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from 'lucide-react';
import {
  FOTO_ALLOGGI,
  localizeLocation,
  localizeSuite,
} from '../CONTENUTI_ALLOGGI';
import { TRANSLATIONS } from '../i18n';
import type {
  AppLanguage,
  PublicCommunityUser,
  Suite,
  SuiteLocation,
} from '../types';
import { CalendarioPrenotazione } from './CalendarioPrenotazione';

interface FotoSicuraProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function FotoSicura({
  src,
  alt,
  className = '',
  fallbackTitle,
}: FotoSicuraProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F3F1EC] via-[#EAE6DD] to-[#E2DDD2] text-[#666158] p-6 text-center ${className}`}
      >
        <Building2 className="w-7 h-7 stroke-[1.25] mb-2 text-[#8A8275]" />
        <span className="font-serif text-base text-[#1C1A17]">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}

interface ElencoSuiteProps {
  suites: Suite[];
  locations: SuiteLocation[];
  lang: AppLanguage;
  initialLocationFilter?: string;
  onSelectSuite: (suiteId: string) => void;
}

export function ElencoSuite({
  suites,
  locations,
  lang,
  initialLocationFilter = 'all',
  onSelectSuite,
}: ElencoSuiteProps) {
  const t = TRANSLATIONS[lang];
  const [locationFilter, setLocationFilter] = useState<string>(initialLocationFilter);

  useEffect(() => {
    setLocationFilter(initialLocationFilter);
  }, [initialLocationFilter]);

  const locationMap: Record<string, SuiteLocation> = {};
  for (const l of locations) {
    locationMap[l.id] = l;
  }

  const filteredSuites = suites.filter((s) =>
    locationFilter === 'all' ? true : s.locationId === locationFilter
  );

  return (
    <section className="max-w-7xl mx-auto px-6 py-14 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E6E2DA]">
        <div className="max-w-2xl">
          <div className="text-xs text-[#666158] mb-2">
            {t.suitesDirectory.kicker}
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#1C1A17] leading-[1.1]">
            {t.suitesDirectory.title}
          </h1>
          <p className="text-sm sm:text-base text-[#666158] mt-3 leading-relaxed">
            {t.suitesDirectory.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F1EC] border border-[#E6E2DA] self-start">
          <button
            type="button"
            onClick={() => setLocationFilter('all')}
            className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              locationFilter === 'all'
                ? 'bg-[#FFFFFF] text-[#1C1A17]'
                : 'text-[#666158] hover:text-[#1C1A17]'
            }`}
          >
            {t.suitesDirectory.filterAll} ({suites.length})
          </button>
          <button
            type="button"
            onClick={() => setLocationFilter('nice')}
            className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              locationFilter === 'nice'
                ? 'bg-[#FFFFFF] text-[#1C1A17]'
                : 'text-[#666158] hover:text-[#1C1A17]'
            }`}
          >
            {t.suitesDirectory.filterNice}
          </button>
          <button
            type="button"
            onClick={() => setLocationFilter('milano')}
            className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              locationFilter === 'milano'
                ? 'bg-[#FFFFFF] text-[#1C1A17]'
                : 'text-[#666158] hover:text-[#1C1A17]'
            }`}
          >
            {t.suitesDirectory.filterMilano}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {filteredSuites.map((suite) => {
          const loc = locationMap[suite.locationId];
          const locText = loc ? localizeLocation(loc, lang) : null;
          const suiteText = localizeSuite(suite, lang);
          const primaryImage = FOTO_ALLOGGI[suite.id]?.[0] || '';
          const isOpen = suite.status === 'open';
          const monthlyPrice = suite.monthlyPriceEur ?? suite.pricePerNight ?? 900;
          const devLabel = suiteText.openingDateLabel
            ? `${t.suitesSection.upcomingPrefix} ${suiteText.openingDateLabel}`
            : locText?.statusLabel || 'In Development';

          return (
            <article
              key={suite.id}
              onClick={() => onSelectSuite(suite.id)}
              className="group border border-[#E6E2DA] bg-[#FFFFFF] flex flex-col cursor-pointer hover:border-[#2C3E35] transition-colors"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#F3F1EC]">
                <FotoSicura
                  src={primaryImage}
                  alt={`${suite.name} — ${locText?.city || ''}`}
                  fallbackTitle={suite.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#666158]">
                    <span>
                      {locText ? `${locText.city}, ${locText.country}` : suite.locationId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        isOpen
                          ? 'font-semibold text-[#2C3E35]'
                          : 'font-semibold text-[#9A7B4F]'
                      }
                    >
                      {isOpen ? t.suitesSection.openBadge : devLabel}
                    </span>
                  </div>

                  <h2 className="font-serif text-2xl font-medium text-[#1C1A17] mt-2">
                    {suite.name}
                  </h2>

                  <p className="text-xs text-[#666158] mt-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{loc?.address}</span>
                  </p>

                  <p className="text-sm text-[#4B4740] mt-3 leading-relaxed">
                    {suiteText.subtitle}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#E6E2DA] flex items-center justify-between gap-4">
                  <div className="text-xs text-[#666158] tabular-nums">
                    <span className="font-serif text-xl font-medium text-[#1C1A17]">
                      €{monthlyPrice}
                    </span>{' '}
                    {t.suitesSection.perMonth} · {t.suitesSection.billsIncluded}
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2C3E35] group-hover:translate-x-0.5 transition-transform whitespace-nowrap shrink-0">
                    {isOpen ? t.suitesDirectory.details : t.suitesDirectory.preview}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

interface DettaglioSuiteProps {
  suite: Suite;
  location?: SuiteLocation;
  lang: AppLanguage;
  member: PublicCommunityUser | null;
  token: string | null;
  onAuthSuccess: (token: string, user: PublicCommunityUser) => void;
  onBack: () => void;
}

export function DettaglioSuite({
  suite,
  location,
  lang,
  member,
  token,
  onAuthSuccess,
  onBack,
}: DettaglioSuiteProps) {
  const t = TRANSLATIONS[lang];
  const locText = location ? localizeLocation(location, lang) : null;
  const suiteText = localizeSuite(suite, lang);
  const images = FOTO_ALLOGGI[suite.id] || [];
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    setActiveImageIdx(0);
  }, [suite.id]);

  const totalImages = images.length;
  const currentImageSrc = images[activeImageIdx] || images[0] || '';
  const isFloorPlan = currentImageSrc.toLowerCase().includes('planimetria');

  const handlePrevImage = () => {
    if (totalImages <= 1) return;
    setActiveImageIdx((prev) => (prev - 1 + totalImages) % totalImages);
  };

  const handleNextImage = () => {
    if (totalImages <= 1) return;
    setActiveImageIdx((prev) => (prev + 1) % totalImages);
  };

  const isOpen = suite.status === 'open';
  const openingLabel =
    suiteText.openingDateLabel || locText?.openingEstimate || 'August 2027';

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 space-y-10">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#666158] hover:text-[#1C1A17] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {t.suitesDirectory.backToAll}
        </button>
      </div>

      <div className="pb-6 border-b border-[#E6E2DA]">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#666158] mb-2">
          <span>{locText?.regionLabel || suite.locationId}</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              isOpen ? 'font-semibold text-[#2C3E35]' : 'font-semibold text-[#9A7B4F]'
            }
          >
            {isOpen
              ? t.suitesDirectory.openNow
              : `${t.suitesDirectory.inDevelopment} ${openingLabel}`}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {suite.sizeSqm} m² · {suite.maxGuests} {t.suitesDirectory.maxGuests} ·{' '}
            {suiteText.floor}
          </span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#1C1A17] leading-[1.1]">
          {suite.name}
        </h1>
        <p className="text-sm text-[#4B4740] mt-2 flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-[#2C3E35] shrink-0" />
          <span>
            {location?.address} — {location?.postalCity}
          </span>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 relative aspect-[16/10] bg-[#F3F1EC] border border-[#E6E2DA] overflow-hidden group">
          <FotoSicura
            src={currentImageSrc}
            alt={`${suite.name} — ${activeImageIdx + 1}`}
            fallbackTitle={
              isFloorPlan ? `${suite.name} · planimetrianizza.png` : suite.name
            }
            className={`w-full h-full ${
              isFloorPlan ? 'object-contain bg-[#FFFFFF] p-3' : 'object-cover'
            }`}
          />

          {totalImages > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrevImage}
                aria-label="Previous photo"
                className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 bg-[#FAF9F6]/90 hover:bg-[#FFFFFF] text-[#1C1A17] border border-[#D8D3C8] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={handleNextImage}
                aria-label="Next photo"
                className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 bg-[#FAF9F6]/90 hover:bg-[#FFFFFF] text-[#1C1A17] border border-[#D8D3C8] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <div className="absolute bottom-3 right-3 px-2.5 py-1 bg-[#1C1A17]/80 text-[#FAF9F6] font-mono text-[11px] tabular-nums">
                {activeImageIdx + 1} / {totalImages}
              </div>
            </>
          )}
        </div>
        <div className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-3">
          {images.map((imgUrl, idx) => {
            const thumbIsFloorPlan = imgUrl.toLowerCase().includes('planimetria');
            return (
              <button
                key={imgUrl}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`aspect-[16/10] overflow-hidden border transition-opacity cursor-pointer bg-[#FFFFFF] ${
                  activeImageIdx === idx
                    ? 'border-[#2C3E35] ring-1 ring-[#2C3E35] opacity-100'
                    : 'border-[#E6E2DA] opacity-75 hover:opacity-100'
                }`}
              >
                <FotoSicura
                  src={imgUrl}
                  alt={`${suite.name} ${idx + 1}`}
                  fallbackTitle={
                    thumbIsFloorPlan ? 'planimetrianizza.png' : suite.name
                  }
                  className={`w-full h-full ${
                    thumbIsFloorPlan ? 'object-contain p-1.5' : 'object-cover'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start pt-4">
        <div className="lg:col-span-7 space-y-10">
          <div>
            <h2 className="font-serif text-3xl font-medium text-[#1C1A17]">
              {t.suitesDirectory.experienceTitle}
            </h2>
            <p className="text-base text-[#3D3A34] mt-3 leading-relaxed">
              {suiteText.description}
            </p>
            <p className="text-sm text-[#666158] mt-4 leading-relaxed">
              {suiteText.designNotes}
            </p>
          </div>

          <div className="pt-8 border-t border-[#E6E2DA]">
            <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
              {t.suitesDirectory.amenitiesTitle}
            </h3>
            <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#3D3A34]">
              {suiteText.amenities.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#2C3E35] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {location && locText && (
            <div className="pt-8 border-t border-[#E6E2DA]">
              <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
                {t.suitesDirectory.neighborhoodTitle} · {locText.city}
              </h3>
              <p className="text-sm text-[#4B4740] mt-2 leading-relaxed">
                {locText.story}
              </p>
              <ul className="mt-4 space-y-2 text-sm text-[#666158]">
                {locText.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <span className="text-[#2C3E35]" aria-hidden="true">
                      —
                    </span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-8 border-t border-[#E6E2DA] grid grid-cols-1 sm:grid-cols-2 gap-8">
            <div>
              <h3 className="font-serif text-xl font-medium text-[#1C1A17]">
                {t.suitesDirectory.rulesTitle}
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-[#666158]">
                {suiteText.houseRules.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-serif text-xl font-medium text-[#1C1A17]">
                {t.suitesDirectory.processTitle}
              </h3>
              <p className="mt-3 text-xs text-[#666158] leading-relaxed">
                {t.suitesDirectory.processDesc}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-8">
          <CalendarioPrenotazione
            suite={suite}
            location={location}
            lang={lang}
            member={member}
            token={token}
            onAuthSuccess={onAuthSuccess}
          />
        </div>
      </div>
    </section>
  );
}
