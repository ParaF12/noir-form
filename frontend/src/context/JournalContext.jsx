import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch, STORAGE_BASE_URL, fetchStaticData, keepImageUrl, shouldPreferStaticData } from '../services/api';

const JournalContext = createContext(null);

const DEFAULT_CATEGORIES = [
  'All',
  'Editorial',
  'Craft',
  'Trends',
  'Showcase',
  'Street Style',
  'Profile',
];

function toAbsoluteImageUrl(src) {
  if (!src || typeof src !== 'string') return src;
  if (/^(https?:)?\/\//i.test(src)) return src;
  if (src.startsWith('/storage/')) return STORAGE_BASE_URL + src.slice('/storage'.length);
  if (src.startsWith('/')) return STORAGE_BASE_URL.replace(/\/storage$/, '') + src;
  return src;
}

export function normalizeArticle(raw, mapImage = toAbsoluteImageUrl) {
  if (!raw) return raw;
  const published = raw.published_at ? new Date(raw.published_at) : new Date();
  const dateStr = isNaN(published.getTime())
    ? new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : published.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const authorRaw = typeof raw.author === 'string' ? raw.author : (raw.author || {});
  const authorName = typeof authorRaw === 'object' ? (authorRaw.name || authorRaw.title || 'Editorial Desk') : (authorRaw || 'Editorial Desk');
  const authorTitle = typeof authorRaw === 'object' ? (authorRaw.title || '') : '';
  const authorBio = typeof authorRaw === 'object' ? (authorRaw.bio || '') : '';
  const authorAvatar = mapImage(typeof authorRaw === 'object' ? (authorRaw.avatar || '') : '');
  return {
    id: raw.id,
    slug: raw.slug,
    title: raw.title,
    category: raw.category || 'Editorial',
    date: dateStr,
    featured: !!raw.featured,
    image: mapImage(raw.cover_image || ''),
    heroImage: mapImage(raw.hero_image || raw.cover_image || ''),
    excerpt: raw.excerpt || '',
    author: {
      name: authorName,
      title: authorTitle,
      avatar: authorAvatar,
      bio: authorBio,
      linkText: 'View All Articles',
    },
    content: Array.isArray(raw.content) ? raw.content : [],
    iconType: 'arrow',
  };
}

export function JournalProvider({ children }) {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    articles.forEach((a) => a.category && set.add(a.category));
    const merged = DEFAULT_CATEGORIES.filter((c) => set.has(c));
    for (const c of set) if (!merged.includes(c)) merged.push(c);
    return merged.length > 1 ? merged : DEFAULT_CATEGORIES;
  }, [articles]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      if (shouldPreferStaticData()) {
        throw new Error('static');
      }
      const data = await apiFetch('/articles?per_page=48&page=1');
      const items = data?.data ?? data ?? [];
      const norm = Array.isArray(items) ? items.map((a) => normalizeArticle(a)) : [];
      setArticles(norm);
    } catch {
      // API unreachable (e.g. static hosting) — fall back to the bundled snapshot.
      try {
        const data = await fetchStaticData('articles');
        const items = data?.data ?? data ?? [];
        const norm = Array.isArray(items) ? items.map((a) => normalizeArticle(a, keepImageUrl)) : [];
        setArticles(norm);
      } catch (e) {
        setError(e?.message || 'Failed to load journal');
        setArticles([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <JournalContext.Provider value={{ articles, loading, error, categories, reload: load }}>
      {children}
    </JournalContext.Provider>
  );
}

export function useJournal() {
  const ctx = useContext(JournalContext);
  if (!ctx) throw new Error('useJournal must be used within JournalProvider');
  return ctx;
}

export function useArticleBySlug(slug) {
  const { articles, loading } = useJournal();
  const [article, setArticle] = useState(null);
  const [state, setState] = useState('loading');

  useEffect(() => {
    let mounted = true;
    if (articles.length) {
      const found = articles.find((a) => a.slug === slug) || null;
      setArticle(found);
      setState(found ? 'ready' : 'not_found');
      return undefined;
    }
    if (!loading && !articles.length) {
      apiFetch(`/articles/${encodeURIComponent(slug)}`)
        .then((raw) => {
          if (!mounted) return;
          const norm = normalizeArticle(raw);
          setArticle(norm);
          setState('ready');
        })
        .catch(() => {
          if (!mounted) return;
          setState('not_found');
        });
    }
    return () => { mounted = false; };
  }, [slug, articles, loading]);

  return { article, state };
}
