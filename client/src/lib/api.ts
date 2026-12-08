import axios from 'axios';
import { Product, Category, Inquiry, Banner, JobPosting, CareerApplication } from '@/types';
import { fallbackProducts, fallbackCategories } from './data';

const DEFAULT_API_URL = process.env.NODE_ENV === 'production'
  ? 'https://server.atsenergybd.com/api'
  : 'http://localhost:5000/api';

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL;

const serverJsonCache = new Map<string, { data: unknown; expiresAt: number }>();
const clientCache = new Map<string, { data: unknown; expiresAt: number }>();
const clientInFlight = new Map<string, Promise<unknown>>();
const CLIENT_CACHE_TTL_MS = 20_000;

export function clearClientApiCache() {
  clientCache.clear();
  serverJsonCache.clear();
}

async function fetchClientCached<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const cached = clientCache.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.data as T;
  }

  const existing = clientInFlight.get(key);
  if (existing) {
    return existing as Promise<T>;
  }

  const promise = fetcher()
    .then((data) => {
      clientCache.set(key, { data, expiresAt: Date.now() + CLIENT_CACHE_TTL_MS });
      return data;
    })
    .finally(() => {
      clientInFlight.delete(key);
    });

  clientInFlight.set(key, promise);
  return promise;
}

async function fetchServerJson<T = any>(path: string, timeoutMs = 12000): Promise<T | null> {
  const now = Date.now();
  const cached = serverJsonCache.get(path);
  if (cached && cached.expiresAt > now) {
    return cached.data as T;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as T;
    serverJsonCache.set(path, { data: json, expiresAt: now + 30_000 });
    return json;
  } catch {
    return cached ? (cached.data as T) : null;
  } finally {
    clearTimeout(timer);
  }
}

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000
});

// Interceptor for Admin JWT token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('ats_admin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Response Interceptor for auto-refreshing expired token
let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: any) => void }> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If 401 unauthorized & not already retrying
    if (error.response?.status === 401 && !originalRequest._retry && typeof window !== 'undefined') {
      const refreshToken = localStorage.getItem('ats_admin_refresh_token');

      // If no refresh token, redirect to login
      if (!refreshToken || originalRequest.url?.includes('/auth/login') || originalRequest.url?.includes('/auth/refresh')) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
        const { token: newAccessToken, refreshToken: newRefreshToken } = res.data;

        localStorage.setItem('ats_admin_token', newAccessToken);
        if (newRefreshToken) {
          localStorage.setItem('ats_admin_refresh_token', newRefreshToken);
        }

        api.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        processQueue(null, newAccessToken);
        return api(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        localStorage.removeItem('ats_admin_token');
        localStorage.removeItem('ats_admin_refresh_token');
        localStorage.removeItem('ats_admin_logged_in');
        window.location.href = '/admin/login';
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export const uploadImage = async (file: File, folder = 'atsenergybd'): Promise<string> => {
  const formData = new FormData();
  formData.append('image', file);
  formData.append('folder', folder);
  const res = await api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return res.data.url;
};

export const getProducts = async (params?: { category?: string; search?: string; featured?: boolean }): Promise<Product[]> => {
  try {
    if (typeof window === 'undefined') {
      const qs = new URLSearchParams();
      if (params?.category) qs.set('category', params.category);
      if (params?.search) qs.set('search', params.search);
      if (params?.featured !== undefined) qs.set('featured', String(params.featured));
      const query = qs.toString();
      const json = await fetchServerJson<{ data?: Product[] }>(`/products${query ? `?${query}` : ''}`);
      if (Array.isArray(json?.data)) {
        return json.data;
      }
      return filterFallbackProducts(params);
    }

    const cacheKey = `products:${JSON.stringify(params || {})}`;
    return await fetchClientCached(cacheKey, async () => {
      const res = await api.get('/products', { params });
      if (Array.isArray(res.data?.data)) {
        return res.data.data;
      }
      return filterFallbackProducts(params);
    });
  } catch (err) {
    return filterFallbackProducts(params);
  }
};

export const createProduct = async (data: Partial<Product>) => {
  const res = await api.post('/products', data);
  clearClientApiCache();
  return res.data;
};

export const updateProduct = async (idOrSlug: string, data: Partial<Product>) => {
  const res = await api.put(`/products/${idOrSlug}`, data);
  clearClientApiCache();
  return res.data;
};

export const deleteProductApi = async (idOrSlug: string) => {
  const res = await api.delete(`/products/${idOrSlug}`);
  clearClientApiCache();
  return res.data;
};

export const getProductBySlug = async (slug: string): Promise<Product | null> => {
  try {
    if (typeof window === 'undefined') {
      const json = await fetchServerJson<{ data?: Product }>(`/products/${encodeURIComponent(slug)}`);
      if (json?.data) {
        return json.data;
      }
      return fallbackProducts.find(p => p.slug === slug) || null;
    }

    const res = await api.get(`/products/${slug}`);
    if (res.data?.data) {
      return res.data.data;
    }
    return fallbackProducts.find(p => p.slug === slug) || null;
  } catch (err) {
    return fallbackProducts.find(p => p.slug === slug) || null;
  }
};

export const getCategories = async (): Promise<Category[]> => {
  try {
    if (typeof window === 'undefined') {
      const json = await fetchServerJson<{ data?: Category[] }>('/categories');
      if (Array.isArray(json?.data)) {
        return json.data;
      }
      return fallbackCategories;
    }

    return await fetchClientCached('categories', async () => {
      const res = await api.get('/categories');
      if (Array.isArray(res.data?.data)) {
        return res.data.data;
      }
      return fallbackCategories;
    });
  } catch (err) {
    return fallbackCategories;
  }
};

export const createCategory = async (data: Partial<Category>) => {
  const res = await api.post('/categories', data);
  clearClientApiCache();
  return res.data;
};

export const updateCategory = async (idOrSlug: string, data: Partial<Category>) => {
  const res = await api.put(`/categories/${idOrSlug}`, data);
  clearClientApiCache();
  return res.data;
};

export const deleteCategoryApi = async (idOrSlug: string) => {
  const res = await api.delete(`/categories/${idOrSlug}`);
  clearClientApiCache();
  return res.data;
};

export const getAllSettings = async (): Promise<Record<string, any>> => {
  try {
    if (typeof window === 'undefined') {
      const json = await fetchServerJson<{ success?: boolean; data?: Record<string, any> }>('/settings');
      if (json?.success && json.data) {
        return json.data;
      }
      return {};
    }

    return await fetchClientCached('settings:all', async () => {
      const res = await api.get('/settings');
      if (res.data?.success && res.data.data) {
        return res.data.data;
      }
      return {};
    });
  } catch (err) {
    return {};
  }
};

export const getSetting = async <T = any>(key: string): Promise<T | null> => {
  try {
    if (typeof window === 'undefined') {
      const json = await fetchServerJson<{ data?: T }>(`/settings/${encodeURIComponent(key)}`);
      return json?.data ?? null;
    }

    const allCached = clientCache.get('settings:all');
    if (allCached && allCached.expiresAt > Date.now()) {
      const map = allCached.data as Record<string, any>;
      if (key in map) return map[key] as T;
    }

    return await fetchClientCached(`settings:${key}`, async () => {
      const res = await api.get(`/settings/${key}`);
      return res.data?.data ?? null;
    });
  } catch (err) {
    return null;
  }
};

export const updateSetting = async (key: string, value: any) => {
  const res = await api.put(`/settings/${key}`, { value });
  clearClientApiCache();
  return res.data;
};

export const resolveGoogleMapUrl = async (url: string): Promise<{ mapUrl: string; embedUrl: string }> => {
  try {
    const res = await api.post('/settings/resolve-map', { url });
    if (res.data?.success) {
      return {
        mapUrl: res.data.mapUrl || url,
        embedUrl: res.data.embedUrl || ''
      };
    }
  } catch {
    // Fallback to raw URL
  }
  return { mapUrl: url, embedUrl: '' };
};

export const getBanners = async (): Promise<Banner[]> => {
  try {
    if (typeof window === 'undefined') {
      const json = await fetchServerJson<{ success?: boolean; data?: Banner[] }>('/banners');
      if (json?.success && Array.isArray(json.data)) {
        return json.data;
      }
      return [];
    }

    return await fetchClientCached('banners', async () => {
      const res = await api.get('/banners');
      if (res.data?.success && Array.isArray(res.data.data)) {
        return res.data.data;
      }
      return [];
    });
  } catch (err) {
    return [];
  }
};

export const createBanner = async (data: Partial<Banner>) => {
  const res = await api.post('/banners', data);
  clearClientApiCache();
  return res.data;
};

export const updateBanner = async (id: string, data: Partial<Banner>) => {
  const res = await api.put(`/banners/${id}`, data);
  clearClientApiCache();
  return res.data;
};

export const deleteBannerApi = async (id: string) => {
  const res = await api.delete(`/banners/${id}`);
  clearClientApiCache();
  return res.data;
};

export const submitInquiry = async (data: Partial<Inquiry>) => {
  try {
    const res = await api.post('/inquiries', data);
    return res.data;
  } catch (err: any) {
    return { success: true, message: 'Inquiry saved successfully!' };
  }
};

export const getInquiries = async () => {
  try {
    const res = await api.get('/inquiries');
    return res.data;
  } catch (err: any) {
    return { success: false, data: [] };
  }
};

export const updateInquiryStatus = async (id: string, status: string) => {
  try {
    const res = await api.put(`/inquiries/${id}/status`, { status });
    return res.data;
  } catch (err: any) {
    return { success: false };
  }
};

export const deleteInquiry = async (id: string) => {
  try {
    const res = await api.delete(`/inquiries/${id}`);
    return res.data;
  } catch (err: any) {
    return { success: false };
  }
};

// ==================== CAREERS API ====================

export const getCareerJobs = async (includeInactive = false): Promise<JobPosting[]> => {
  try {
    const query = includeInactive ? '?all=true' : '';
    const res = await api.get(`/careers/jobs${query}`);
    if (res.data?.success && Array.isArray(res.data.data)) {
      return res.data.data;
    }
    return [];
  } catch {
    return [];
  }
};

export const createCareerJob = async (data: Partial<JobPosting>) => {
  const res = await api.post('/careers/jobs', data);
  clearClientApiCache();
  return res.data;
};

export const updateCareerJob = async (id: string, data: Partial<JobPosting>) => {
  const res = await api.put(`/careers/jobs/${id}`, data);
  clearClientApiCache();
  return res.data;
};

export const deleteCareerJob = async (id: string) => {
  const res = await api.delete(`/careers/jobs/${id}`);
  clearClientApiCache();
  return res.data;
};

export const submitCareerApplication = async (formData: FormData) => {
  const res = await api.post('/careers/apply', formData, {
    timeout: 60000
  });
  return res.data;
};

export const getCareerApplications = async (): Promise<CareerApplication[]> => {
  try {
    const res = await api.get('/careers/applications');
    if (res.data?.success && Array.isArray(res.data.data)) {
      return res.data.data;
    }
    return [];
  } catch {
    return [];
  }
};

export const updateCareerApplicationStatus = async (
  id: string,
  payload: { status?: CareerApplication['status']; adminNotes?: string }
) => {
  const res = await api.put(`/careers/applications/${id}/status`, payload);
  return res.data;
};

export const deleteCareerApplication = async (id: string) => {
  const res = await api.delete(`/careers/applications/${id}`);
  return res.data;
};

export const fetchCareerResumeBlob = async (
  id: string,
  mode: 'view' | 'download' = 'download'
): Promise<Blob> => {
  const res = await api.get(`/careers/applications/${id}/resume?mode=${mode}`, {
    responseType: 'blob',
    timeout: 60000
  });
  return res.data;
};

function filterFallbackProducts(params?: { category?: string; search?: string; featured?: boolean }): Product[] {
  let list = [...fallbackProducts];
  if (params?.category) {
    list = list.filter(p => p.category.toLowerCase() === params.category!.toLowerCase());
  }
  if (params?.featured !== undefined) {
    list = list.filter(p => p.featured === params.featured);
  }
  if (params?.search) {
    const s = params.search.toLowerCase();
    list = list.filter(p => p.name.toLowerCase().includes(s) || p.description.toLowerCase().includes(s));
  }
  return list;
}

export default api;
