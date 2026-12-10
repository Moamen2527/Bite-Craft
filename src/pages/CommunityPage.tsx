import { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  Flag,
  Heart,
  MessageCircle,
  Search,
  Send,
  Sparkles,
  UserCheck,
  UserPlus,
  Wand2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { type BurgerConfig, formatEgp, type PizzaConfig } from '../lib/pricing';

interface CommunityComment {
  id: number;
  body: string;
  authorName: string;
  createdAt: string;
}

interface CommunityPost {
  id: number;
  creationId: number;
  userId: number;
  title: string;
  description: string | null;
  studioType: 'burger' | 'pizza';
  configSnapshot: BurgerConfig | PizzaConfig;
  priceMinorSnapshot: number;
  isFeatured: boolean;
  likesCount: number;
  commentsCount: number;
  remixesCount: number;
  createdAt: string;
  authorName: string;
  authorAvatar: string | null;
  comments: CommunityComment[];
  likedByMe: boolean;
  savedByMe: boolean;
  followingAuthor: boolean;
}

export function CommunityPage() {
  const { lang, t, user, signInWithGoogle, setStudioDraft, navigate, pushToast } = useApp();
  const [filter, setFilter] = useState<'trending' | 'newest' | 'featured'>('trending');
  const [studioType, setStudioType] = useState<'all' | 'burger' | 'pizza'>('all');
  const [search, setSearch] = useState('');
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedComments, setExpandedComments] = useState<Record<number, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<number, string>>({});
  const [reportingId, setReportingId] = useState<number | null>(null);
  const [reportReason, setReportReason] = useState('');

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ filter, studioType });
      if (search.trim()) params.set('search', search.trim());
      const res = await apiFetch<{ posts: CommunityPost[] }>(`/api/community?${params.toString()}`);
      setPosts(res.posts);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : t.common.error, 'error');
    } finally {
      setLoading(false);
    }
  }, [filter, studioType, search, pushToast, t.common.error]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const requireSignedIn = async (): Promise<boolean> => {
    if (user) return true;
    pushToast(lang === 'ar' ? 'يرجى تسجيل الدخول أولاً' : 'Please sign in to interact with creators', 'info');
    await signInWithGoogle();
    return false;
  };

  const handleLike = async (postId: number) => {
    if (!(await requireSignedIn())) return;
    try {
      const res = await apiFetch<{ liked: boolean }>(`/api/community/${postId}/like`, { method: 'POST' });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                likedByMe: res.liked,
                likesCount: Math.max(0, p.likesCount + (res.liked ? 1 : -1)),
              }
            : p,
        ),
      );
    } catch (err) {
      pushToast(err instanceof Error ? err.message : t.common.error, 'error');
    }
  };

  const handleSave = async (postId: number) => {
    if (!(await requireSignedIn())) return;
    try {
      const res = await apiFetch<{ saved: boolean }>(`/api/community/${postId}/save`, { method: 'POST' });
      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, savedByMe: res.saved } : p)));
      pushToast(res.saved ? 'Saved to your collection' : 'Removed from saved', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : t.common.error, 'error');
    }
  };

  const handleFollow = async (authorId: number) => {
    if (!(await requireSignedIn())) return;
    if (user && user.id === authorId) return;
    try {
      const res = await apiFetch<{ following: boolean }>(`/api/community/follow/${authorId}`, { method: 'POST' });
      setPosts((prev) => prev.map((p) => (p.userId === authorId ? { ...p, followingAuthor: res.following } : p)));
    } catch (err) {
      pushToast(err instanceof Error ? err.message : t.common.error, 'error');
    }
  };

  const handleComment = async (postId: number) => {
    if (!(await requireSignedIn())) return;
    const body = (commentDrafts[postId] || '').trim();
    if (!body) return;
    try {
      const res = await apiFetch<{ comment: CommunityComment }>(`/api/community/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, commentsCount: p.commentsCount + 1, comments: [res.comment, ...p.comments] }
            : p,
        ),
      );
      setCommentDrafts((d) => ({ ...d, [postId]: '' }));
    } catch (err) {
      pushToast(err instanceof Error ? err.message : t.common.error, 'error');
    }
  };

  const handleReportSubmit = async (postId: number) => {
    if (reportReason.trim().length < 3) return;
    try {
      await apiFetch(`/api/community/${postId}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason: reportReason.trim() }),
      });
      setReportingId(null);
      setReportReason('');
      pushToast(lang === 'ar' ? 'تم استلام البلاغ للمراجعة' : 'Report submitted to moderation team', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : t.common.error, 'error');
    }
  };

  const handleTryCreation = async (post: CommunityPost) => {
    apiFetch(`/api/community/${post.id}/remix`, { method: 'POST' }).catch(() => null);
    setStudioDraft({
      studioType: post.studioType,
      name: `${post.title} Remix`,
      config: post.configSnapshot,
    });
    navigate(post.studioType === 'burger' ? '/studio/burger' : '/studio/pizza');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 pb-24 md:pb-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[#F15A3B]">BiteCraft Creators</p>
          <h1 className="font-display text-3xl font-bold text-[#292522] sm:text-4xl mt-1">{t.community.title}</h1>
          <p className="mt-2 text-sm text-[#292522]/75">{t.community.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate('/studio/burger')}
            className="h-10 rounded-lg bg-[#F15A3B] px-4 text-xs font-bold text-[#292522] hover:brightness-95"
          >
            {t.hero.createBurger}
          </button>
          <button
            type="button"
            onClick={() => navigate('/studio/pizza')}
            className="h-10 rounded-lg border border-[#292522] bg-[#292522] px-4 text-xs font-bold text-[#FFF3DF]"
          >
            {t.hero.createPizza}
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(['trending', 'newest', 'featured'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`h-9 rounded-lg px-3.5 text-xs font-bold transition ${
                filter === tab
                  ? 'bg-[#292522] text-[#FFF3DF]'
                  : 'border border-[#E7D7BE] bg-[#FFF3DF] text-[#292522]/80 hover:text-[#292522]'
              }`}
            >
              {t.community[tab]}
            </button>
          ))}
          <span className="mx-1 text-[#292522]/25">|</span>
          {(['all', 'burger', 'pizza'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStudioType(st)}
              className={`h-9 rounded-lg px-3 text-xs font-semibold ${
                studioType === st
                  ? 'bg-[#FFC64A] text-[#292522]'
                  : 'border border-[#E7D7BE] bg-[#FFF3DF] text-[#292522]/75'
              }`}
            >
              {st === 'all' ? (lang === 'ar' ? 'الكل' : 'All') : st === 'burger' ? (lang === 'ar' ? 'برجر' : 'Burgers') : lang === 'ar' ? 'بيتزا' : 'Pizzas'}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#292522]/45" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.search}
            aria-label={t.common.search}
            className="h-9 w-full rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] ps-9 pe-3 text-xs text-[#292522]"
          />
        </div>
      </div>

      {/* Feed Grid */}
      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC]" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-12 text-center text-sm text-[#292522]/70">
          {t.community.empty}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {posts.map((post) => {
            const commentsOpen = Boolean(expandedComments[post.id]);
            const cfgBurger = post.studioType === 'burger' ? (post.configSnapshot as BurgerConfig) : null;
            const cfgPizza = post.studioType === 'pizza' ? (post.configSnapshot as PizzaConfig) : null;

            return (
              <article
                key={post.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E7D7BE] bg-[#FFF8EC] p-6 transition hover:border-[#292522]/30"
              >
                <div className="space-y-4">
                  {/* Author Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#292522]/65">
                        <span className="font-bold text-[#F15A3B] uppercase">
                          {post.studioType === 'burger' ? '3D Burger' : '3D Pizza'}
                        </span>
                        <span>·</span>
                        <span>{post.authorName}</span>
                        {post.isFeatured && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 text-[#64856A] font-bold">
                              <Sparkles className="h-3 w-3" /> {t.community.featured}
                            </span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-xl font-bold text-[#292522] mt-1">{post.title}</h2>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-num text-base font-bold text-[#292522]">
                        {formatEgp(post.priceMinorSnapshot, lang)}
                      </span>
                      {(!user || user.id !== post.userId) && (
                        <button
                          type="button"
                          onClick={() => handleFollow(post.userId)}
                          className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                            post.followingAuthor
                              ? 'border-[#64856A] bg-[#64856A]/15 text-[#292522]'
                              : 'border-[#E7D7BE] bg-[#FFF3DF] text-[#292522]'
                          }`}
                        >
                          {post.followingAuthor ? <UserCheck className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
                          {post.followingAuthor ? t.community.following : t.community.follow}
                        </button>
                      )}
                    </div>
                  </div>

                  {post.description && <p className="text-sm text-[#292522]/80">{post.description}</p>}

                  {/* Recipe Breakdown Snapshot */}
                  <div className="rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] p-3.5 text-xs text-[#292522]/80 space-y-1">
                    {cfgBurger && (
                      <>
                        <div>
                          <strong>Size & Bun:</strong> {cfgBurger.size} · {cfgBurger.bunSlug}
                        </div>
                        <div>
                          <strong>Patties ({cfgBurger.patties?.length || 1}):</strong>{' '}
                          {cfgBurger.patties?.map((p) => p.slug).join(', ')}
                        </div>
                        {cfgBurger.cheeses?.length > 0 && (
                          <div>
                            <strong>Cheeses:</strong> {cfgBurger.cheeses.join(', ')}
                          </div>
                        )}
                        {cfgBurger.toppings?.length > 0 && (
                          <div>
                            <strong>Toppings:</strong> {cfgBurger.toppings.map((tp) => `${tp.qty}x ${tp.slug}`).join(', ')}
                          </div>
                        )}
                      </>
                    )}
                    {cfgPizza && (
                      <>
                        <div>
                          <strong>Size & Crust:</strong> {cfgPizza.size} · {cfgPizza.crustSlug}
                        </div>
                        <div>
                          <strong>Base:</strong> {cfgPizza.sauceSlug} · {cfgPizza.cheeseSlug}
                          {cfgPizza.extraCheese ? ' (+Extra Cheese)' : ''}
                        </div>
                        <div>
                          <strong>Toppings:</strong>{' '}
                          {cfgPizza.halfAndHalf
                            ? `Left (${cfgPizza.leftToppings?.map((tp) => tp.slug).join(', ') || 'none'}) | Right (${
                                cfgPizza.rightToppings?.map((tp) => tp.slug).join(', ') || 'none'
                              })`
                            : cfgPizza.leftToppings?.map((tp) => tp.slug).join(', ') || 'Classic Cheese'}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-5 pt-4 border-t border-[#E7D7BE] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleLike(post.id)}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                          post.likedByMe
                            ? 'border-[#F15A3B] bg-[#F15A3B]/15 text-[#292522]'
                            : 'border-[#E7D7BE] bg-[#FFF3DF] text-[#292522]/80'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${post.likedByMe ? 'fill-[#F15A3B] text-[#F15A3B]' : ''}`} />
                        <span className="font-mono-num">{post.likesCount}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedComments((e) => ({ ...e, [post.id]: !e[post.id] }))}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] px-3 text-xs font-semibold text-[#292522]/80"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span className="font-mono-num">{post.commentsCount}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSave(post.id)}
                        aria-label={t.community.save}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${
                          post.savedByMe
                            ? 'border-[#FFC64A] bg-[#FFC64A]/25 text-[#292522]'
                            : 'border-[#E7D7BE] bg-[#FFF3DF] text-[#292522]/75'
                        }`}
                      >
                        <Bookmark className={`h-3.5 w-3.5 ${post.savedByMe ? 'fill-[#292522]' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportingId(reportingId === post.id ? null : post.id)}
                        aria-label={`${t.community.report} ${post.title}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7D7BE] bg-[#FFF3DF] text-[#292522]/60 hover:text-[#F15A3B]"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleTryCreation(post)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F15A3B] px-3.5 text-xs font-bold text-[#292522] hover:brightness-95"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      {t.community.tryCreation}
                    </button>
                  </div>

                  {reportingId === post.id && (
                    <div className="flex gap-2 rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] p-2.5">
                      <input
                        type="text"
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        placeholder="Reason for report..."
                        className="h-8 flex-1 rounded border border-[#E7D7BE] bg-[#FFF8EC] px-2.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleReportSubmit(post.id)}
                        className="h-8 rounded bg-[#292522] px-3 text-xs font-semibold text-[#FFF3DF]"
                      >
                        Submit
                      </button>
                    </div>
                  )}

                  {commentsOpen && (
                    <div className="space-y-2.5 rounded-xl border border-[#E7D7BE] bg-[#FFF3DF] p-3">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={commentDrafts[post.id] || ''}
                          onChange={(e) => setCommentDrafts((d) => ({ ...d, [post.id]: e.target.value }))}
                          placeholder={t.community.addComment}
                          className="h-9 flex-1 rounded-lg border border-[#E7D7BE] bg-[#FFF8EC] px-3 text-xs text-[#292522]"
                        />
                        <button
                          type="button"
                          onClick={() => handleComment(post.id)}
                          className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#292522] px-3 text-xs font-semibold text-[#FFF3DF]"
                        >
                          <Send className="h-3.5 w-3.5" />
                          {t.community.postComment}
                        </button>
                      </div>
                      <div className="max-h-40 space-y-1.5 overflow-y-auto">
                        {post.comments.length === 0 ? (
                          <p className="text-[11px] text-[#292522]/55">No comments yet.</p>
                        ) : (
                          post.comments.map((c) => (
                            <div key={c.id} className="rounded-lg bg-[#FFF8EC] px-2.5 py-1.5 text-xs">
                              <span className="font-bold text-[#292522]">{c.authorName}: </span>
                              <span className="text-[#292522]/80">{c.body}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
