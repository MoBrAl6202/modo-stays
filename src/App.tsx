import { useCallback, useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  LogOut,
  MapPin,
  Menu,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AreaHost } from './components/AreaHost';
import { DettaglioSuite, ElencoSuite, FotoSicura } from './components/CatalogoSuite';
import { MappaDestinazioni } from './components/MappaDestinazioni';
import { ModoCommunity } from './components/ModoCommunity';
import {
  BRAND_INFO,
  FOTO_ALLOGGI,
  FOTO_GENERALI,
  localizeLocation,
} from './CONTENUTI_ALLOGGI';
import { TRANSLATIONS } from './i18n';
import type {
  AppLanguage,
  AvailabilityBlock,
  PublicCommunityUser,
  Suite,
  SuiteLocation,
} from './types';

type AppView = 'home' | 'suites' | 'suite-detail' | 'community' | 'host';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(
    2,
    '0'
  )}`;
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handler = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  const content = <ModoStaysShell quotaExceeded={quotaExceeded} />;

  if (!MAPS_API_KEY) {
    return content;
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      libraries={['marker', 'places']}
      language="en"
      region="FR"
    >
      {content}
    </APIProvider>
  );
}

function ModoStaysShell({ quotaExceeded }: { quotaExceeded: boolean }) {
  const [lang, setLang] = useState<AppLanguage>('en');
  const t = TRANSLATIONS[lang];

  const [view, setView] = useState<AppView>('home');
  const [selectedSuiteId, setSelectedSuiteId] = useState<string | null>(null);
  const [suitesLocationFilter, setSuitesLocationFilter] = useState<string>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Member Auth strictly in React memory state (never localStorage/sessionStorage)
  const [memberToken, setMemberToken] = useState<string | null>(null);
  const [memberUser, setMemberUser] = useState<PublicCommunityUser | null>(null);

  const [locations, setLocations] = useState<SuiteLocation[]>([]);
  const [suites, setSuites] = useState<Suite[]>([]);
  const [mapEmbedUrl, setMapEmbedUrl] = useState<string>(BRAND_INFO.mappaMyMapsUrl);
  const [loadingData, setLoadingData] = useState(true);

  // Live availability preview on homepage beside 5-Step Process
  const [homeAvailBlocks, setHomeAvailBlocks] = useState<AvailabilityBlock[]>([]);
  const [homeViewYear, setHomeViewYear] = useState<number>(() => new Date().getFullYear());
  const [homeViewMonth, setHomeViewMonth] = useState<number>(() => new Date().getMonth());

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const suiteParam = params.get('suite');
    if (suiteParam) {
      setSelectedSuiteId(suiteParam);
      setView('suite-detail');
    }
  }, []);

  const loadCatalog = useCallback(async () => {
    setLoadingData(true);
    try {
      const [locRes, suiteRes, availRes] = await Promise.all([
        fetch('/api/locations'),
        fetch('/api/suites'),
        fetch('/api/suites/carlone-lumiere/availability'),
      ]);
      if (locRes.ok) {
        const locJson = (await locRes.json()) as {
          locations: SuiteLocation[];
          mapEmbedUrl?: string;
        };
        setLocations(locJson.locations || []);
        if (locJson.mapEmbedUrl !== undefined) {
          setMapEmbedUrl(locJson.mapEmbedUrl);
        }
      }
      if (suiteRes.ok) {
        const suiteJson = (await suiteRes.json()) as { suites: Suite[] };
        setSuites(suiteJson.suites || []);
      }
      if (availRes.ok) {
        const availJson = (await availRes.json()) as {
          blockedRanges: AvailabilityBlock[];
        };
        setHomeAvailBlocks(availJson.blockedRanges || []);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const handleAuthSuccess = useCallback((token: string, user: PublicCommunityUser) => {
    setMemberToken(token);
    setMemberUser(user);
  }, []);

  const handleSignOut = useCallback(() => {
    setMemberToken(null);
    setMemberUser(null);
  }, []);

  const navigateTo = useCallback((nextView: AppView, scrollTop = true) => {
    setView(nextView);
    setMobileMenuOpen(false);
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const openSuiteDetail = useCallback((suiteId: string) => {
    setSelectedSuiteId(suiteId);
    setView('suite-detail');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectLocationAction = useCallback(
    (locationId: string) => {
      const match = suites.find((s) => s.locationId === locationId);
      if (match) {
        openSuiteDetail(match.id);
        return;
      }
      setSuitesLocationFilter(locationId);
      setView('suites');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [suites, openSuiteDetail]
  );

  const handleScrollToSection = useCallback(
    (sectionId: string) => {
      setMobileMenuOpen(false);
      if (view !== 'home') {
        setView('home');
        setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [view]
  );

  const activeSuite = useMemo(
    () => suites.find((s) => s.id === selectedSuiteId) || null,
    [suites, selectedSuiteId]
  );

  const locationMap = useMemo(() => {
    const rec: Record<string, SuiteLocation> = {};
    for (const loc of locations) rec[loc.id] = loc;
    return rec;
  }, [locations]);

  const todayIso = useMemo(() => getTodayIso(), []);
  const homeCalendarCells = useMemo(() => {
    const firstDay = new Date(Date.UTC(homeViewYear, homeViewMonth, 1));
    const daysInMonth = new Date(
      Date.UTC(homeViewYear, homeViewMonth + 1, 0)
    ).getUTCDate();
    const jsDay = firstDay.getUTCDay();
    const leadingEmpty = jsDay === 0 ? 6 : jsDay - 1;
    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < leadingEmpty; i += 1) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({ day: d, iso: toIsoDate(homeViewYear, homeViewMonth, d) });
    }
    return cells;
  }, [homeViewYear, homeViewMonth]);

  const isHomeDateBlocked = useCallback(
    (iso: string) =>
      homeAvailBlocks.some((b) => iso >= b.checkIn && iso < b.checkOut),
    [homeAvailBlocks]
  );

  const niceSuite = suites.find((s) => s.id === 'carlone-lumiere') || suites[0];
  const niceMonthly = niceSuite?.monthlyPriceEur ?? 900;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1C1A17]">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>Google Maps Platform quota reached.</span>
        </div>
      )}

      {/* Header with Brand + Tagline above divider line + Nav + Top-Right EN/FR/IT */}
      <header className="border-b border-[#E6E2DA] bg-[#FAF9F6]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          {/* Left: Brand Name & Tagline directly underneath */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="text-left shrink-0 cursor-pointer group"
          >
            <div className="font-serif text-2xl sm:text-[26px] font-semibold tracking-tight text-[#1C1A17] leading-none">
              {BRAND_INFO.nome}
            </div>
            <div className="text-[11px] sm:text-xs text-[#666158] mt-1 tracking-tight max-w-xs sm:max-w-md leading-snug">
              {BRAND_INFO.vision}
            </div>
          </button>

          {/* Center Nav */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#666158]"
          >
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className={`hover:text-[#1C1A17] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                view === 'home'
                  ? 'text-[#1C1A17] border-b border-[#2C3E35]'
                  : 'border-b border-transparent'
              }`}
            >
              {t.nav.collection}
            </button>
            <button
              type="button"
              onClick={() => handleScrollToSection('destinazioni')}
              className="hover:text-[#1C1A17] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b border-transparent"
            >
              {t.nav.destinations}
            </button>
            <button
              type="button"
              onClick={() => {
                setSuitesLocationFilter('all');
                navigateTo('suites');
              }}
              className={`hover:text-[#1C1A17] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                view === 'suites' || view === 'suite-detail'
                  ? 'text-[#1C1A17] border-b border-[#2C3E35]'
                  : 'border-b border-transparent'
              }`}
            >
              {t.nav.suites}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('community')}
              className={`hover:text-[#1C1A17] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                view === 'community'
                  ? 'text-[#1C1A17] border-b border-[#2C3E35]'
                  : 'border-b border-transparent'
              }`}
            >
              {t.nav.community}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('host')}
              className={`hover:text-[#1C1A17] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                view === 'host'
                  ? 'text-[#1C1A17] border-b border-[#2C3E35]'
                  : 'border-b border-transparent'
              }`}
            >
              {t.nav.hostArea}
            </button>
          </nav>

          {/* Right Controls: Language Switcher (EN | FR | IT) + Member Auth + CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              role="group"
              aria-label="Language selector"
              className="flex items-center border border-[#D8D3C8] bg-[#FFFFFF] p-0.5 text-[11px] font-medium"
            >
              {(['en', 'fr', 'it'] as AppLanguage[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2 py-1 uppercase transition-colors cursor-pointer ${
                    lang === code
                      ? 'bg-[#2C3E35] text-[#FAF9F6]'
                      : 'text-[#666158] hover:text-[#1C1A17]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            {memberUser ? (
              <div className="hidden sm:flex items-center gap-2 border border-[#C6D5CA] bg-[#E9EFEA] px-2.5 py-1.5 text-xs text-[#1F2D26]">
                <UserCheck className="w-3.5 h-3.5 text-[#2C3E35]" />
                <button
                  type="button"
                  onClick={() => navigateTo('community')}
                  className="font-medium hover:underline cursor-pointer max-w-[110px] truncate"
                >
                  {memberUser.name}
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label={t.nav.signOut}
                  className="text-[#666158] hover:text-[#1C1A17] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => navigateTo('community')}
                className="hidden sm:inline-flex px-3 py-2 text-xs font-medium border border-[#D8D3C8] bg-[#FFFFFF] text-[#1C1A17] hover:bg-[#F3F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.nav.signIn}
              </button>
            )}

            <button
              type="button"
              onClick={() => openSuiteDetail('carlone-lumiere')}
              className="hidden md:inline-flex px-4 py-2 text-xs font-medium text-[#FAF9F6] bg-[#2C3E35] hover:bg-[#1F2D26] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.applyNow}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menu"
              className="lg:hidden p-2 text-[#1C1A17] border border-[#E6E2DA] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E6E2DA] bg-[#FFFFFF] px-6 py-4 space-y-3 text-sm">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="block w-full text-left py-1.5 text-[#1C1A17]"
            >
              {t.nav.collection}
            </button>
            <button
              type="button"
              onClick={() => handleScrollToSection('destinazioni')}
              className="block w-full text-left py-1.5 text-[#1C1A17]"
            >
              {t.nav.destinations}
            </button>
            <button
              type="button"
              onClick={() => {
                setSuitesLocationFilter('all');
                navigateTo('suites');
              }}
              className="block w-full text-left py-1.5 text-[#1C1A17]"
            >
              {t.nav.suites}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('community')}
              className="block w-full text-left py-1.5 text-[#1C1A17]"
            >
              {t.nav.community}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('host')}
              className="block w-full text-left py-1.5 text-[#1C1A17]"
            >
              {t.nav.hostArea}
            </button>
            <button
              type="button"
              onClick={() => openSuiteDetail('carlone-lumiere')}
              className="w-full py-2.5 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium mt-2"
            >
              {t.nav.applyNow}
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {view === 'home' && (
          <>
            {/* 1. Hero Section */}
            <section className="max-w-7xl mx-auto px-6 pt-10 pb-14 lg:pt-14 lg:pb-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-between py-2">
                  <div>
                    <p className="text-xs font-medium text-[#2C3E35] tracking-wide">
                      {t.hero.kicker}
                    </p>
                    <h1
                      className="font-serif font-medium text-[#1C1A17] mt-4 leading-[1.06]"
                      style={{
                        fontSize: 'clamp(2.4rem, 4vw, 3.7rem)',
                        textWrap: 'balance',
                      }}
                    >
                      {t.hero.headline}
                    </h1>
                    <p className="text-base text-[#4B4740] mt-6 leading-relaxed max-w-md">
                      {t.hero.subtitle}
                    </p>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-6">
                    <button
                      type="button"
                      onClick={() => {
                        setSuitesLocationFilter('all');
                        navigateTo('suites');
                      }}
                      className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#2C3E35] text-[#FAF9F6] text-sm font-medium hover:bg-[#1F2D26] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {t.hero.ctaPrimary}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleScrollToSection('selection-process')}
                      className="text-sm font-medium text-[#1C1A17] hover:text-[#2C3E35] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {t.hero.ctaSecondary}
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 border border-[#E6E2DA] bg-[#F3F1EC] overflow-hidden min-h-[320px] lg:min-h-[480px]">
                  <FotoSicura
                    src={FOTO_GENERALI.heroPrincipale}
                    alt="Modo Stays — Nice Apartment"
                    fallbackTitle={BRAND_INFO.nome}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              {/* 3-Column Architectural Strip */}
              <div className="mt-12 grid grid-cols-1 md:grid-cols-3 border border-[#E6E2DA] bg-[#FFFFFF] divide-y md:divide-y-0 md:divide-x divide-[#E6E2DA]">
                <div className="p-5">
                  <div className="text-xs text-[#2C3E35] font-semibold">
                    {t.strip.niceStatus}
                  </div>
                  <div className="font-serif text-xl text-[#1C1A17] mt-1">
                    Boulevard Carlone, 35
                  </div>
                  <div className="text-xs text-[#666158] mt-1">
                    Suite Carlone Lumière · €{niceMonthly} {t.suitesSection.perMonth} (
                    {t.suitesSection.billsIncluded})
                  </div>
                </div>
                <div className="p-5">
                  <div className="text-xs text-[#9A7B4F] font-semibold">
                    {t.strip.milanoStatus}
                  </div>
                  <div className="font-serif text-xl text-[#1C1A17] mt-1">
                    {t.strip.milanoTitle}
                  </div>
                  <div className="text-xs text-[#666158] mt-1">
                    {t.strip.milanoSub}
                  </div>
                </div>
                <div className="p-5">
                  <div className="text-xs text-[#666158] font-medium">
                    {t.strip.termsLabel}
                  </div>
                  <div className="font-serif text-xl text-[#1C1A17] mt-1">
                    {t.strip.termsTitle}
                  </div>
                  <div className="text-xs text-[#666158] mt-1">
                    {t.strip.termsSub}
                  </div>
                </div>
              </div>
            </section>

            {/* 2. OUR VISION Section */}
            <section className="border-t border-[#E6E2DA] bg-[#F3F1EC]/70 py-16">
              <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                <div className="lg:col-span-5 aspect-[4/3] border border-[#E6E2DA] bg-[#FFFFFF] overflow-hidden">
                  <FotoSicura
                    src={FOTO_GENERALI.dettaglioOspitalita}
                    alt="Modo Stays Interior Detail"
                    fallbackTitle={BRAND_INFO.nome}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="lg:col-span-7 space-y-6">
                  <div>
                    <p className="text-xs text-[#2C3E35] font-semibold tracking-wide uppercase">
                      {t.vision.label}
                    </p>
                    <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1A17] mt-2 leading-tight">
                      {t.vision.headline}
                    </h2>
                  </div>

                  <div className="space-y-4 text-sm sm:text-base text-[#3D3A34] leading-relaxed">
                    <p className="font-medium text-[#1C1A17]">{t.vision.p1}</p>
                    <p>{t.vision.p2}</p>
                    <p>{t.vision.p3}</p>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => navigateTo('community')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#2C3E35] text-[#2C3E35] text-xs font-semibold hover:bg-[#2C3E35] hover:text-[#FAF9F6] transition-colors cursor-pointer"
                    >
                      <Users className="w-4 h-4" />
                      {t.nav.community}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. 5-PHASE SELECTION PROCESS + LIVE CALENDAR SIDE-BY-SIDE */}
            <section
              id="selection-process"
              className="border-t border-[#E6E2DA] bg-[#FFFFFF] py-16"
            >
              <div className="max-w-7xl mx-auto px-6 space-y-10">
                <div className="max-w-3xl">
                  <p className="text-xs text-[#2C3E35] font-semibold uppercase tracking-wide">
                    {t.process.label}
                  </p>
                  <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1A17] mt-1.5">
                    {t.process.headline}
                  </h2>
                  <p className="text-sm text-[#666158] mt-3 leading-relaxed">
                    {t.process.intro}
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                  {/* Left 7 cols: 5 Big Numbered Circles */}
                  <div className="lg:col-span-7 space-y-4">
                    {t.process.steps.map((step, idx) => (
                      <div
                        key={step.number}
                        className="flex items-start gap-5 p-5 border border-[#E6E2DA] bg-[#FAF9F6]"
                      >
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#2C3E35] text-[#FAF9F6] font-serif text-xl sm:text-2xl font-semibold flex items-center justify-center shrink-0 tabular-nums">
                          {step.number}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-serif text-xl font-medium text-[#1C1A17]">
                              {step.title}
                            </h3>
                            {idx === 0 && step.badge && (
                              <button
                                type="button"
                                onClick={() => navigateTo('community')}
                                className="text-xs font-semibold text-[#2C3E35] underline underline-offset-4 hover:text-[#1A2620] cursor-pointer"
                              >
                                {step.badge} →
                              </button>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-[#4B4740] mt-1.5 leading-relaxed">
                            {step.summary}
                          </p>
                          {step.highlight && (
                            <p className="mt-2.5 px-3 py-2 bg-[#E9EFEA] border-l-2 border-[#2C3E35] text-xs font-medium text-[#1F2D26] leading-relaxed">
                              {step.highlight}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Right 5 cols: Live Availability Preview beside the 5 Steps */}
                  <div className="lg:col-span-5 border border-[#E6E2DA] bg-[#FAF9F6] p-6 space-y-4">
                    <div>
                      <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
                        {t.process.calendarCardTitle}
                      </h3>
                      <p className="text-xs text-[#666158] mt-1">
                        {t.process.calendarCardSubtitle}
                      </p>
                    </div>

                    <div className="bg-[#FFFFFF] border border-[#E6E2DA] p-4">
                      <div className="flex items-center justify-between mb-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (homeViewMonth === 0) {
                              setHomeViewMonth(11);
                              setHomeViewYear((y) => y - 1);
                            } else {
                              setHomeViewMonth((m) => m - 1);
                            }
                          }}
                          className="p-1.5 border border-[#E6E2DA] hover:bg-[#F3F1EC] cursor-pointer"
                          aria-label={t.booking.prevMonth}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="font-serif text-base font-medium text-[#1C1A17]">
                          {t.months[homeViewMonth]} {homeViewYear}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (homeViewMonth === 11) {
                              setHomeViewMonth(0);
                              setHomeViewYear((y) => y + 1);
                            } else {
                              setHomeViewMonth((m) => m + 1);
                            }
                          }}
                          className="p-1.5 border border-[#E6E2DA] hover:bg-[#F3F1EC] cursor-pointer"
                          aria-label={t.booking.nextMonth}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-[#666158] mb-1">
                        {t.weekdays.map((w) => (
                          <div key={w}>{w}</div>
                        ))}
                      </div>

                      <div className="grid grid-cols-7 gap-1">
                        {homeCalendarCells.map((cell, idx) => {
                          if (!cell.day || !cell.iso) {
                            return <div key={`hempty-${idx}`} className="h-8" />;
                          }
                          const isPast = cell.iso < todayIso;
                          const blocked = isHomeDateBlocked(cell.iso);
                          return (
                            <div
                              key={cell.iso}
                              className={`h-8 text-[11px] border tabular-nums flex items-center justify-center ${
                                isPast
                                  ? 'bg-[#F7F5F0] text-[#B8B1A3] border-transparent'
                                  : blocked
                                  ? 'bg-[#EFECE6] text-[#8E877B] border-transparent line-through'
                                  : 'bg-[#FAF9F6] text-[#1C1A17] border-[#E6E2DA]'
                              }`}
                            >
                              {cell.day}
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-3 flex items-center gap-4 text-[11px] text-[#666158]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3 h-3 border border-[#E6E2DA] bg-[#FAF9F6] inline-block" />
                          {t.process.availableLabel}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3 h-3 bg-[#EFECE6] inline-block" />
                          {t.process.occupiedLabel}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#4B4740] leading-relaxed">
                      {t.process.calendarManagedNote}
                    </p>

                    <button
                      type="button"
                      onClick={() => openSuiteDetail('carlone-lumiere')}
                      className="w-full py-3 px-5 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {t.process.openBookingCta}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* 4. Interactive Locations Map */}
            <section
              id="destinazioni"
              className="max-w-7xl mx-auto px-6 py-16 space-y-8 border-t border-[#E6E2DA]"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#666158] font-medium">
                    {t.destinations.label}
                  </p>
                  <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1A17] mt-1.5">
                    {t.destinations.headline}
                  </h2>
                </div>
                <p className="text-sm text-[#666158] max-w-md">
                  {t.destinations.subtitle}
                </p>
              </div>

              {loadingData ? (
                <div className="h-[460px] bg-[#F3F1EC] border border-[#E6E2DA] flex items-center justify-center text-sm text-[#666158]">
                  {t.destinations.loading}
                </div>
              ) : (
                <MappaDestinazioni
                  locations={locations}
                  lang={lang}
                  hasApiKey={Boolean(MAPS_API_KEY)}
                  mapEmbedUrl={mapEmbedUrl}
                  onSelectLocationAction={handleSelectLocationAction}
                />
              )}
            </section>

            {/* 5. Featured Suites Showcase */}
            <section className="border-t border-[#E6E2DA] bg-[#FFFFFF] py-16">
              <div className="max-w-7xl mx-auto px-6 space-y-10">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#666158] font-medium">
                      {t.suitesSection.label}
                    </p>
                    <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1A17] mt-1.5">
                      {t.suitesSection.headline}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSuitesLocationFilter('all');
                      navigateTo('suites');
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2C3E35] hover:text-[#1F2D26] underline underline-offset-4 cursor-pointer"
                  >
                    {t.suitesSection.viewAll}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {suites.map((suite) => {
                    const loc = locationMap[suite.locationId];
                    const locText = loc ? localizeLocation(loc, lang) : null;
                    const img = FOTO_ALLOGGI[suite.id]?.[0] || '';
                    const isOpen = suite.status === 'open';
                    const monthlyPrice =
                      suite.monthlyPriceEur ?? suite.pricePerNight ?? 900;
                    const openingText =
                      suite.openingDateTranslations?.[lang] ||
                      suite.openingDateLabel ||
                      'August 2027';

                    return (
                      <article
                        key={suite.id}
                        onClick={() => openSuiteDetail(suite.id)}
                        className="group border border-[#E6E2DA] bg-[#FAF9F6] flex flex-col cursor-pointer hover:border-[#2C3E35] transition-colors"
                      >
                        <div className="aspect-[4/3] overflow-hidden bg-[#F3F1EC]">
                          <FotoSicura
                            src={img}
                            alt={suite.name}
                            fallbackTitle={suite.name}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="p-5 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 text-xs text-[#666158]">
                              <span>{locText?.city || suite.locationId}</span>
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  isOpen
                                    ? 'font-semibold text-[#2C3E35]'
                                    : 'font-semibold text-[#9A7B4F]'
                                }
                              >
                                {isOpen
                                  ? t.suitesSection.openBadge
                                  : `${t.suitesSection.upcomingPrefix} ${openingText}`}
                              </span>
                            </div>
                            <h3 className="font-serif text-xl font-medium text-[#1C1A17] mt-2">
                              {suite.name}
                            </h3>
                            <p className="text-xs text-[#666158] mt-1 flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 shrink-0" />
                              <span>{loc?.address}</span>
                            </p>
                          </div>

                          <div className="mt-5 pt-3.5 border-t border-[#E6E2DA] flex items-center justify-between text-xs gap-3">
                            <div className="tabular-nums text-[#3D3A34]">
                              <strong className="font-serif text-lg font-medium text-[#1C1A17]">
                                €{monthlyPrice}
                              </strong>{' '}
                              {t.suitesSection.perMonth} · {t.suitesSection.billsIncluded}{' '}
                              <span className="text-[#666158]">
                                ({t.suitesSection.depositShort})
                              </span>
                            </div>
                            <span className="font-semibold text-[#2C3E35] inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                              {isOpen ? t.suitesSection.apply : t.suitesSection.discover}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>
          </>
        )}

        {view === 'suites' && (
          <ElencoSuite
            suites={suites}
            locations={locations}
            lang={lang}
            initialLocationFilter={suitesLocationFilter}
            onSelectSuite={openSuiteDetail}
          />
        )}

        {view === 'suite-detail' && activeSuite && (
          <DettaglioSuite
            suite={activeSuite}
            location={locationMap[activeSuite.locationId]}
            lang={lang}
            member={memberUser}
            token={memberToken}
            onAuthSuccess={handleAuthSuccess}
            onBack={() => navigateTo('suites')}
          />
        )}

        {view === 'community' && (
          <ModoCommunity
            lang={lang}
            member={memberUser}
            token={memberToken}
            onAuthSuccess={handleAuthSuccess}
            onSignOut={handleSignOut}
            onApplyNow={() => openSuiteDetail('carlone-lumiere')}
          />
        )}

        {view === 'host' && <AreaHost lang={lang} onCatalogUpdated={loadCatalog} />}
      </main>

      <footer className="border-t border-[#E6E2DA] bg-[#FAF9F6] mt-16">
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 text-xs text-[#666158]">
          <div className="md:col-span-5 space-y-2">
            <div className="font-serif text-2xl font-medium text-[#1C1A17]">
              {BRAND_INFO.nome}
            </div>
            <p className="text-[#2C3E35] font-medium">{BRAND_INFO.vision}</p>
            <p className="leading-relaxed max-w-sm">{t.footer.summary}</p>
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <div className="font-semibold text-[#1C1A17]">{t.footer.addressesTitle}</div>
            <p>{t.footer.niceAddr}</p>
            <p>{t.footer.milanoAddr}</p>
          </div>

          <div className="md:col-span-3 flex flex-col md:items-end gap-2">
            <div className="font-semibold text-[#1C1A17]">{t.footer.navTitle}</div>
            <button
              type="button"
              onClick={() => navigateTo('suites')}
              className="hover:text-[#1C1A17] cursor-pointer"
            >
              {t.nav.suites}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('community')}
              className="hover:text-[#1C1A17] cursor-pointer"
            >
              {t.nav.community}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('host')}
              className="hover:text-[#1C1A17] cursor-pointer"
            >
              {t.nav.hostArea}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
