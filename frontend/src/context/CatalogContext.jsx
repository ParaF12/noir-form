import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { apiFetch, STORAGE_BASE_URL, fetchStaticData, keepImageUrl, shouldPreferStaticData } from '../services/api';
import { categories as defaultCategories, filterOptions as defaultFilterOptions } from '../data/products';

const CatalogContext = createContext(null);

function toAbsoluteImageUrl(src) {
  if (!src || typeof src !== 'string') return src;
  if (/^(https?:)?\/\//i.test(src)) return src;
  if (src.startsWith('/storage/')) {
    return STORAGE_BASE_URL + src.slice('/storage'.length);
  }
  if (src.startsWith('/')) {
    return STORAGE_BASE_URL.replace(/\/storage$/, '') + src;
  }
  return src;
}

export function normalizeProduct(raw, mapImage = toAbsoluteImageUrl) {
  if (!raw) return raw;
  const images = Array.isArray(raw.images) && raw.images.length
    ? raw.images.map(mapImage)
    : [''];
  const gender = Array.isArray(raw.gender) ? raw.gender : [];
  const sizes = Array.isArray(raw.sizes) ? raw.sizes : ['R', 'M', 'L', 'XL'];
  return {
    id: raw.id,
    slug: raw.slug,
    name: raw.name,
    category: raw.category,
    price: Number(raw.price) || 0,
    oldPrice: raw.old_price != null ? Number(raw.old_price) : null,
    sale: !!raw.sale,
    newArrival: !!raw.new_arrival,
    featured: !!raw.featured,
    soldOut: !!raw.sold_out,
    gender,
    sizes,
    description: raw.description || '',
    material: raw.material || '',
    sizeFit: raw.size_fit || '',
    shipping: raw.shipping || '',
    images,
    colors: [],
  };
}

export function CatalogProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const usingStatic = useRef(false);

  const categories = defaultCategories;
  const filterOptions = defaultFilterOptions;

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      if (shouldPreferStaticData()) {
        throw new Error('static');
      }
      let data = null;
      try {
        data = await apiFetch('/products?per_page=96&page=1');
      } catch {
        data = await apiFetch('/products?per_page=48&page=1');
      }
      const items = data?.data ?? data ?? [];
      const norm = Array.isArray(items) ? items.map((p) => normalizeProduct(p)) : [];
      usingStatic.current = false;
      setProducts(norm);
    } catch {
      // API unreachable (e.g. static hosting) — fall back to the bundled snapshot.
      try {
        const data = await fetchStaticData('products');
        const items = data?.data ?? data ?? [];
        const norm = Array.isArray(items) ? items.map((p) => normalizeProduct(p, keepImageUrl)) : [];
        usingStatic.current = true;
        setProducts(norm);
      } catch (e) {
        setError(e?.message || 'Failed to load catalog');
        setProducts([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(() => {
      if (!usingStatic.current) load();
    }, 45000);
    return () => clearInterval(id);
  }, []);

  return (
    <CatalogContext.Provider value={{ products, loading, error, categories, filterOptions, reload: load }}>
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used within CatalogProvider');
  return ctx;
}

export function useProductBySlug(slug) {
  const { products, loading } = useCatalog();
  const [product, setProduct] = useState(null);
  const [state, setState] = useState('loading');

  useEffect(() => {
    let mounted = true;
    if (products.length) {
      const found = products.find((p) => p.slug === slug) || null;
      setProduct(found);
      setState(found ? 'ready' : 'not_found');
      return undefined;
    }
    if (!loading && !products.length) {
      apiFetch(`/products/${encodeURIComponent(slug)}`)
        .then((raw) => {
          if (!mounted) return;
          const norm = normalizeProduct(raw);
          setProduct(norm);
          setState('ready');
        })
        .catch(() => {
          if (!mounted) return;
          setState('not_found');
        });
    }
    return () => { mounted = false; };
  }, [slug, products, loading]);

  return { product, state };
}
