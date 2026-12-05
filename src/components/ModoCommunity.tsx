import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  LogOut,
  MessageSquare,
  Send,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n';
import type {
  AppLanguage,
  CommunityPost,
  CommunityTopic,
  PublicCommunityUser,
} from '../types';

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
  const [cityFilter, setCityFilter] = useState<'all' | 'nice' | 'milano' | 'general'>('all');

  // Auth form state
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('');
  const [roleLabel, setRoleLabel] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  // Composer state
  const [postCity, setPostCity] = useState<'nice' | 'milano' | 'general'>('nice');
  const [postTopic, setPostTopic] = useState<CommunityTopic>('tips');
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [postError, setPostError] = useState('');

  // Reply drafts keyed by post.id
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyingPostId, setReplyingPostId] = useState<string | null>(null);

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

  const filteredPosts = useMemo(() => {
    if (cityFilter === 'all') return posts;
    return posts.filter((p) => p.cityTag === cityFilter);
  }, [posts, cityFilter]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        authMode === 'register'
          ? { name, email, password, city, roleLabel }
          : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: PublicCommunityUser;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      onAuthSuccess(data.token, data.user);
      setPassword('');
    } catch {
      setAuthError('Connection error. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setPostError('');
    setPublishing(true);
    try {
      const res = await fetch('/api/community/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          cityTag: postCity,
          topic: postTopic,
          title: postTitle,
          body: postBody,
        }),
      });
      const data = (await res.json()) as { post?: CommunityPost; error?: string };
      if (!res.ok || !data.post) {
        setPostError(data.error || 'Could not publish post.');
        return;
      }
      setPosts((prev) => [data.post!, ...prev]);
      setPostTitle('');
      setPostBody('');
    } catch {
      setPostError('Connection error while publishing.');
    } finally {
      setPublishing(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    if (!token) return;
    const text = (replyDrafts[postId] || '').trim();
    if (!text) return;

    setReplyingPostId(postId);
    try {
      const res = await fetch(`/api/community/posts/${postId}/replies`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ body: text }),
      });
      const data = (await res.json()) as { post?: CommunityPost };
      if (res.ok && data.post) {
        setPosts((prev) => prev.map((p) => (p.id === postId ? data.post! : p)));
        setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
      }
    } finally {
      setReplyingPostId(null);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!token) return;
    const res = await fetch(`/api/community/posts/${postId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    }
  };

  const formatCityLabel = (tag: 'nice' | 'milano' | 'general') => {
    if (tag === 'nice') return t.community.filterNice;
    if (tag === 'milano') return t.community.filterMilano;
    return t.community.filterGeneral;
  };

  const formatShortDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(
        lang === 'fr' ? 'fr-FR' : lang === 'it' ? 'it-IT' : 'en-US',
        { month: 'short', day: 'numeric', year: 'numeric' }
      );
    } catch {
      return iso.slice(0, 10);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-6 py-14 space-y-12">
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column: Account Auth or Post Composer */}
        <div className="lg:col-span-5 space-y-6">
          {!member ? (
            <div className="border border-[#E6E2DA] bg-[#FFFFFF] p-6 sm:p-7">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#2C3E35] mb-1.5">
                <UserPlus className="w-4 h-4" />
                <span>{t.community.loginPanelTitle}</span>
              </div>
              <p className="text-xs text-[#666158] leading-relaxed">
                {t.community.loginPanelDesc}
              </p>

              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F3F1EC] border border-[#E6E2DA] mt-5">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError('');
                  }}
                  className={`py-2 text-xs font-medium transition-colors cursor-pointer ${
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
                  className={`py-2 text-xs font-medium transition-colors cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-[#FFFFFF] text-[#1C1A17]'
                      : 'text-[#666158] hover:text-[#1C1A17]'
                  }`}
                >
                  {t.booking.tabLogin}
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="mt-5 space-y-3.5">
                {authMode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-[#4B4740] mb-1">
                        {t.booking.fullName}
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Clara Rossi"
                        className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#4B4740] mb-1">
                          {t.booking.cityOrigin}
                        </label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="London / Lyon / Milan"
                          className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#4B4740] mb-1">
                          {t.booking.roleLabel}
                        </label>
                        <input
                          type="text"
                          value={roleLabel}
                          onChange={(e) => setRoleLabel(e.target.value)}
                          placeholder="Remote UX / Master Student"
                          className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#4B4740] mb-1">
                    {t.booking.email}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4B4740] mb-1">
                    {t.booking.password}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                  />
                </div>

                {authError && <p className="text-xs text-[#B84A39]">{authError}</p>}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 px-4 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {authMode === 'register'
                    ? t.booking.tabCreateAccount
                    : t.booking.tabLogin}
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="border border-[#C6D5CA] bg-[#E9EFEA] p-5 flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2C3E35]">
                    <UserCheck className="w-4 h-4" />
                    <span>{t.community.loggedInAs}</span>
                  </div>
                  <div className="font-serif text-xl font-medium text-[#1C1A17] mt-1">
                    {member.name}
                  </div>
                  <div className="text-xs text-[#4B4740] mt-0.5">
                    {member.roleLabel}
                    {member.city ? ` · ${member.city}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2C3E35] hover:underline cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {t.nav.signOut}
                </button>
              </div>

              <div className="border border-[#E6E2DA] bg-[#FFFFFF] p-6">
                <h2 className="font-serif text-2xl font-medium text-[#1C1A17]">
                  {t.community.newPostTitle}
                </h2>

                <form onSubmit={handlePublishPost} className="mt-4 space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#4B4740] mb-1">
                        {t.community.postCityLabel}
                      </label>
                      <select
                        value={postCity}
                        onChange={(e) =>
                          setPostCity(e.target.value as 'nice' | 'milano' | 'general')
                        }
                        className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8]"
                      >
                        <option value="nice">{t.community.filterNice}</option>
                        <option value="milano">{t.community.filterMilano}</option>
                        <option value="general">{t.community.filterGeneral}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#4B4740] mb-1">
                        {t.community.postTopicLabel}
                      </label>
                      <select
                        value={postTopic}
                        onChange={(e) => setPostTopic(e.target.value as CommunityTopic)}
                        className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8]"
                      >
                        {(Object.keys(t.community.topics) as CommunityTopic[]).map(
                          (topicKey) => (
                            <option key={topicKey} value={topicKey}>
                              {t.community.topics[topicKey]}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      required
                      maxLength={140}
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      placeholder={t.community.postTitlePlaceholder}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                    />
                  </div>

                  <div>
                    <textarea
                      rows={4}
                      required
                      maxLength={2000}
                      value={postBody}
                      onChange={(e) => setPostBody(e.target.value)}
                      placeholder={t.community.postBodyPlaceholder}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                    />
                  </div>

                  {postError && <p className="text-xs text-[#B84A39]">{postError}</p>}

                  <button
                    type="submit"
                    disabled={publishing}
                    className="w-full py-2.5 px-4 bg-[#2C3E35] text-[#FAF9F6] text-xs font-medium hover:bg-[#1F2D26] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {t.community.publishPost}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* Right column: Posts feed */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F1EC] border border-[#E6E2DA] w-fit">
            {(
              [
                { key: 'all', label: t.community.filterAllCities },
                { key: 'nice', label: t.community.filterNice },
                { key: 'milano', label: t.community.filterMilano },
                { key: 'general', label: t.community.filterGeneral },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setCityFilter(item.key)}
                className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cityFilter === item.key
                    ? 'bg-[#FFFFFF] text-[#1C1A17]'
                    : 'text-[#666158] hover:text-[#1C1A17]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {!member && (
            <div className="p-4 bg-[#F3F1EC] border border-[#E6E2DA] text-xs text-[#4B4740]">
              {t.community.signInToInteract}
            </div>
          )}

          {loadingPosts ? (
            <div className="p-10 bg-[#FFFFFF] border border-[#E6E2DA] text-center text-xs text-[#666158]">
              Loading...
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="p-10 bg-[#FFFFFF] border border-[#E6E2DA] text-center text-sm text-[#666158]">
              {t.community.emptyState}
            </div>
          ) : (
            <div className="space-y-5">
              {filteredPosts.map((post) => (
                <article
                  key={post.id}
                  className="border border-[#E6E2DA] bg-[#FFFFFF] p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#666158]">
                      <span className="font-semibold text-[#2C3E35]">
                        {formatCityLabel(post.cityTag)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{t.community.topics[post.topic] || post.topic}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatShortDate(post.createdAt)}</span>
                    </div>

                    {member && member.id === post.authorId && (
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        className="inline-flex items-center gap-1 text-xs text-[#B84A39] hover:underline cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {t.community.deletePost}
                      </button>
                    )}
                  </div>

                  <div>
                    <h3 className="font-serif text-2xl font-medium text-[#1C1A17] leading-snug">
                      {post.title}
                    </h3>
                    <div className="text-xs text-[#666158] mt-1">
                      {post.authorName} · {post.authorRole}
                    </div>
                  </div>

                  <p className="text-sm text-[#3D3A34] leading-relaxed whitespace-pre-line">
                    {post.body}
                  </p>

                  {/* Replies */}
                  <div className="pt-4 border-t border-[#E6E2DA] space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#666158]">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span className="tabular-nums">
                        {post.replies.length} {t.community.repliesCount}
                      </span>
                    </div>

                    {post.replies.length > 0 && (
                      <div className="space-y-2.5 pl-4 border-l border-[#DFDAD0]">
                        {post.replies.map((reply) => (
                          <div key={reply.id} className="text-xs space-y-0.5">
                            <div className="font-medium text-[#1C1A17]">
                              {reply.authorName}{' '}
                              <span className="font-normal text-[#666158]">
                                · {reply.authorRole} · {formatShortDate(reply.createdAt)}
                              </span>
                            </div>
                            <p className="text-[#4B4740] leading-relaxed">{reply.body}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {member && (
                      <form
                        onSubmit={(e) => handleReplySubmit(e, post.id)}
                        className="flex gap-2 pt-1"
                      >
                        <input
                          type="text"
                          value={replyDrafts[post.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                          placeholder={t.community.replyPlaceholder}
                          className="flex-1 px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8D3C8] focus:outline-none focus:border-[#2C3E35]"
                        />
                        <button
                          type="submit"
                          disabled={replyingPostId === post.id}
                          className="px-3.5 py-2 border border-[#2C3E35] text-[#2C3E35] text-xs font-medium hover:bg-[#2C3E35] hover:text-[#FAF9F6] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          {t.community.replyButton}
                        </button>
                      </form>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
