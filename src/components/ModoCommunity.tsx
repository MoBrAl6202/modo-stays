import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Send,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n';
import type { AppLanguage, CommunityPost, PublicCommunityUser } from '../types';

type CityRoomId = 'nice' | 'milano';

interface ModoCommunityProps {
  lang: AppLanguage;
  member: PublicCommunityUser | null;
  token: string | null;
  onAuthSuccess: (token: string, user: PublicCommunityUser) => void;
  onSignOut: () => void;
  onApplyNow: () => void;
}

export function ModoCommunity({
  lang,
  member,
  token,
  onAuthSuccess,
  onSignOut,
  onApplyNow,
}: ModoCommunityProps) {
  const t = TRANSLATIONS[lang];

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [selectedCity, setSelectedCity] = useState<CityRoomId>('nice');

  // Auth form state
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('');
  const [roleLabel, setRoleLabel] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authEmailFeedback, setAuthEmailFeedback] = useState<string>('');

  // Chat composer state
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');

  const fetchPosts = useCallback(async () => {
    setLoadingPosts(true);
    try {
      const res = await fetch('/api/community/posts');
      if (res.ok) {
        const data = (await res.json()) as { posts: CommunityPost[] };
        setPosts(data.posts || []);
      }
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const cityRooms = useMemo(
    () => [
      {
        id: 'nice' as CityRoomId,
        name: t.community.filterNice,
        subtitle: 'Boulevard Carlone, 35',
        badge: t.community.openCityBadge,
        badgeOpen: true,
        chatSubtitle: t.community.chatSubtitleNice,
        placeholder: t.community.messagePlaceholderNice,
      },
      {
        id: 'milano' as CityRoomId,
        name: t.community.filterMilano,
        subtitle: "Viale Beatrice d'Este, 7",
        badge: t.community.upcomingCityBadge,
        badgeOpen: false,
        chatSubtitle: t.community.chatSubtitleMilano,
        placeholder: t.community.messagePlaceholderMilano,
      },
    ],
    [t.community]
  );

  const activeRoom = useMemo(
    () => cityRooms.find((r) => r.id === selectedCity) || cityRooms[0],
    [cityRooms, selectedCity]
  );

  // Chronological chat order (oldest top -> newest bottom) per selected city
  const cityMessages = useMemo(() => {
    return posts
      .filter((p) => p.cityTag === selectedCity)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [posts, selectedCity]);

  const countByCity = useMemo(() => {
    const counts: Record<CityRoomId, number> = { nice: 0, milano: 0 };
    for (const p of posts) {
      if (p.cityTag === 'nice') counts.nice += 1;
      if (p.cityTag === 'milano') counts.milano += 1;
    }
    return counts;
  }, [posts]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthEmailFeedback('');
    setAuthSubmitting(true);
    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        authMode === 'register'
          ? { name, email, password, city, roleLabel, preferredLanguage: lang }
          : { email, password, preferredLanguage: lang };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: PublicCommunityUser;
        emailStatus?: { sent?: boolean; recipient?: string; reason?: string };
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      onAuthSuccess(data.token, data.user);
      setPassword('');
      if (data.emailStatus?.sent) {
        setAuthEmailFeedback(`${t.community.loginEmailNotice} (${data.user.email})`);
      }
    } catch {
      setAuthError('Connection error. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const clean = messageText.trim();
    if (clean.length < 2) return;

    setSendError('');
    setSending(true);
    try {
      const res = await fetch('/api/community/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          cityTag: selectedCity,
          topic: 'tips',
          title: '',
          body: clean,
        }),
      });
      const data = (await res.json()) as { post?: CommunityPost; error?: string };
      if (!res.ok || !data.post) {
        setSendError(data.error || 'Could not send message.');
        return;
      }
      setPosts((prev) => [...prev, data.post!]);
      setMessageText('');
    } catch {
      setSendError('Connection error while sending message.');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (postId: string) => {
    if (!token) return;
    const res = await fetch(`/api/community/posts/${postId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    }
  };

  const formatShortDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(
        lang === 'fr' ? 'fr-FR' : lang === 'it' ? 'it-IT' : 'en-US',
        { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
      );
    } catch {
      return iso.slice(0, 10);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-6 py-14 space-y-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E6E2DA]">
        <div className="max-w-2xl">
          <div className="text-xs font-medium text-[#2C3E35] mb-2">
            {t.community.kicker}
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#1C1A17] leading-[1.08]">
            {t.community.title}
          </h1>
          <p className="text-sm sm:text-base text-[#666158] mt-3 leading-relaxed">
            {t.community.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onApplyNow}
          className="inline-flex items-center gap-2 px-5 py-3 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer"
        >
          {t.nav.applyNow}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Top Horizontal Member Login / Profile Bar — directly above Modo Community */}
      {!member ? (
        <div className="border border-[#E6E2DA] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#2C3E35]">
                <UserPlus className="w-4 h-4" />
                <span>{t.community.loginPanelTitle}</span>
              </div>
              <p className="text-xs text-[#666158] mt-1 leading-relaxed">
                {t.community.loginPanelDesc}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F3F1EC] border border-[#E6E2DA] shrink-0 self-start sm:self-center">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                }}
                className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  authMode === 'register'
                    ? 'bg-[#FFFFFF] text-[#1C1A17]'
                    : 'text-[#666158] hover:text-[#1C1A17]'
                }`}
              >
                {t.booking.tabCreateAccount}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
                className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  authMode === 'login'
                    ? 'bg-[#FFFFFF] text-[#1C1A17]'
                    : 'text-[#666158] hover:text-[#1C1A17]'
                }`}
              >
                {t.booking.tabLogin}
              </button>
            </div>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-2.5">
            {authMode === 'register' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-medium text-[#4B4740] mb-1">
                    {t.booking.fullName}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Clara Rossi"
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-medium text-[#4B4740] mb-1">
                    {t.booking.cityOrigin}
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="London / Milan"
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-medium text-[#4B4740] mb-1">
                    {t.booking.roleLabel}
                  </label>
                  <input
                    type="text"
                    value={roleLabel}
                    onChange={(e) => setRoleLabel(e.target.value)}
                    placeholder="Work / Study"
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-medium text-[#4B4740] mb-1">
                    {t.booking.email}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-medium text-[#4B4740] mb-1">
                    {t.booking.password}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                  />
                </div>
                <div className="lg:col-span-2">
                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full py-2.5 px-4 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {t.booking.tabCreateAccount}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-5">
                  <label className="block text-[11px] font-medium text-[#4B4740] mb-1">
                    {t.booking.email}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-medium text-[#4B4740] mb-1">
                    {t.booking.password}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                  />
                </div>
                <div className="md:col-span-3">
                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full py-2.5 px-4 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {t.booking.tabLogin}
                  </button>
                </div>
              </div>
            )}

            {authError && <p className="text-xs text-[#B84A39]">{authError}</p>}
          </form>
        </div>
      ) : (
        <div className="border border-[#C6D5CA] bg-[#E9EFEA] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2C3E35]">
              <UserCheck className="w-4 h-4" />
              <span>{t.community.loggedInAs}</span>
            </div>
            <div className="font-serif text-lg font-medium text-[#1C1A17]">
              {member.name}
            </div>
            <div className="text-xs text-[#4B4740]">{member.email}</div>
            {(member.roleLabel || member.city) && (
              <div className="text-[11px] text-[#666158]">
                {member.roleLabel}
                {member.city ? ` · ${member.city}` : ''}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            {authEmailFeedback && (
              <div className="flex items-center gap-1.5 text-[11px] text-[#1F2D26]">
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span>{authEmailFeedback}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setAuthEmailFeedback('');
                onSignOut();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#C6D5CA] bg-[#FFFFFF] text-xs font-medium text-[#2C3E35] hover:bg-[#FAF9F6] cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t.nav.signOut}
            </button>
          </div>
        </div>
      )}

      {/* Modo Community Below: Cities List + Selected City Chat Room */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column: Cities List */}
        <div className="lg:col-span-4 space-y-6">
          {/* City Directory */}
          <div className="border border-[#E6E2DA] bg-[#FFFFFF] p-5 space-y-3">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#1C1A17]">
                {t.community.citiesListTitle}
              </h2>
              <p className="text-xs text-[#666158] mt-0.5">
                {t.community.citiesListHint}
              </p>
            </div>

            <div className="space-y-2 pt-1">
              {cityRooms.map((room) => {
                const isSelected = room.id === selectedCity;
                const count = countByCity[room.id] || 0;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setSelectedCity(room.id)}
                    className={`w-full text-left p-4 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#2C3E35] text-[#FAF9F6] border-[#2C3E35]'
                        : 'bg-[#FAF9F6] text-[#1C1A17] border-[#E6E2DA] hover:border-[#2C3E35]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-xl font-medium flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 shrink-0" />
                        {room.name}
                      </span>
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 ${
                          isSelected
                            ? 'bg-[#FAF9F6]/15 text-[#FAF9F6]'
                            : room.badgeOpen
                            ? 'bg-[#E9EFEA] text-[#2C3E35]'
                            : 'bg-[#F3F1EC] text-[#9A7B4F]'
                        }`}
                      >
                        {room.badge}
                      </span>
                    </div>
                    <div
                      className={`text-xs mt-1.5 flex items-center justify-between ${
                        isSelected ? 'text-[#FAF9F6]/80' : 'text-[#666158]'
                      }`}
                    >
                      <span>{room.subtitle}</span>
                      <span className="tabular-nums">
                        {count} {t.community.messagesCount}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right column: Selected City Chat Room */}
        <div className="lg:col-span-8 border border-[#E6E2DA] bg-[#FFFFFF] flex flex-col min-h-[540px]">
          {/* Chat Header */}
          <div className="p-5 sm:p-6 border-b border-[#E6E2DA] bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#2C3E35] uppercase tracking-wide">
                {t.community.chatTitlePrefix}
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1C1A17] mt-0.5">
                {activeRoom.name}
              </h2>
              <p className="text-xs text-[#666158] mt-1">{activeRoom.chatSubtitle}</p>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E6E2DA] bg-[#FFFFFF] text-xs text-[#4B4740] tabular-nums">
              <MessageSquare className="w-3.5 h-3.5 text-[#2C3E35]" />
              <span>
                {cityMessages.length} {t.community.messagesCount}
              </span>
            </div>
          </div>

          {/* Chat Message Stream */}
          <div className="flex-1 p-5 sm:p-6 space-y-3.5 overflow-y-auto max-h-[520px]">
            {loadingPosts ? (
              <div className="py-12 text-center text-xs text-[#666158]">Loading...</div>
            ) : cityMessages.length === 0 ? (
              <div className="py-14 text-center text-sm text-[#666158]">
                {t.community.emptyState}
              </div>
            ) : (
              cityMessages.map((msg) => {
                const isMine = Boolean(member && member.id === msg.authorId);
                return (
                  <div
                    key={msg.id}
                    className={`p-4 border ${
                      isMine
                        ? 'bg-[#E9EFEA]/60 border-[#C6D5CA] ml-4 sm:ml-10'
                        : 'bg-[#FAF9F6] border-[#E6E2DA] mr-4 sm:mr-10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-xs">
                        <span className="font-semibold text-[#1C1A17]">
                          {msg.authorName}
                        </span>{' '}
                        <span className="text-[#666158]">
                          · {msg.authorRole} · {formatShortDate(msg.createdAt)}
                        </span>
                      </div>

                      {isMine && (
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(msg.id)}
                          className="inline-flex items-center gap-1 text-[11px] text-[#B84A39] hover:underline cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                          {t.community.deleteMessage}
                        </button>
                      )}
                    </div>

                    {msg.title && (
                      <div className="font-medium text-sm text-[#1C1A17] mt-1.5">
                        {msg.title}
                      </div>
                    )}
                    <p className="text-sm text-[#3D3A34] mt-1.5 leading-relaxed whitespace-pre-line">
                      {msg.body}
                    </p>

                    {msg.replies && msg.replies.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-[#E6E2DA] space-y-1.5 pl-3 border-l border-[#D8D3C8]">
                        {msg.replies.map((reply) => (
                          <div key={reply.id} className="text-xs">
                            <span className="font-medium text-[#1C1A17]">
                              {reply.authorName}:
                            </span>{' '}
                            <span className="text-[#4B4740]">{reply.body}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Chat Input Footer */}
          <div className="p-4 sm:p-5 border-t border-[#E6E2DA] bg-[#FAF9F6]">
            {member ? (
              <form onSubmit={handleSendMessage} className="space-y-2">
                <div className="flex gap-2.5">
                  <input
                    type="text"
                    required
                    maxLength={2000}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder={activeRoom.placeholder}
                    className="flex-1 px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                  />
                  <button
                    type="submit"
                    disabled={sending || messageText.trim().length < 2}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {t.community.sendMessage}
                  </button>
                </div>
                {sendError && <p className="text-xs text-[#B84A39]">{sendError}</p>}
              </form>
            ) : (
              <p className="text-xs text-[#4B4740] text-center py-1">
                {t.community.signInToInteract}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
