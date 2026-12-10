import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { NewsProvider, useNews } from './context/NewsContext';
import { CategoryType } from './types/news';
import { Header } from './components/layout/Header';
import { BreakingTicker } from './components/layout/BreakingTicker';
import { Footer } from './components/layout/Footer';
import { HeroGrid } from './components/home/HeroGrid';
import { LatestFeed } from './components/home/LatestFeed';
import { CategorySection } from './components/home/CategorySection';
import { AdminFloatingBar } from './components/layout/AdminFloatingBar';
import { AdBanner } from './components/public/AdBanner';
import { LazyBoundary } from './components/common/LazyBoundary';

const VideoReportsSection = lazy(() =>
  import('./components/home/VideoReportsSection').then((m) => ({ default: m.VideoReportsSection })),
);
const PhotoStoriesSection = lazy(() =>
  import('./components/home/PhotoStoriesSection').then((m) => ({ default: m.PhotoStoriesSection })),
);
const ArticleView = lazy(() =>
  import('./components/article/ArticleView').then((m) => ({ default: m.ArticleView })),
);
const AdminDashboard = lazy(() =>
  import('./components/cms/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);
const SubmitNewsModal = lazy(() =>
  import('./components/public/SubmitNewsModal').then((m) => ({ default: m.SubmitNewsModal })),
);
const SearchModal = lazy(() =>
  import('./components/public/SearchModal').then((m) => ({ default: m.SearchModal })),
);
const PolicyPages = lazy(() =>
  import('./components/public/PolicyPages').then((m) => ({ default: m.PolicyPages })),
);
const SeoModal = lazy(() =>
  import('./components/public/SeoModal').then((m) => ({ default: m.SeoModal })),
);
const BookmarksModal = lazy(() =>
  import('./components/public/BookmarksModal').then((m) => ({ default: m.BookmarksModal })),
);
const AdminLoginModal = lazy(() =>
  import('./components/auth/AdminLoginModal').then((m) => ({ default: m.AdminLoginModal })),
);
import { generateNewsArticleJsonLd, generateBreadcrumbJsonLd, generateArticleFaqJsonLd, generateWebSiteJsonLd, getSiteUrl, resolveAbsoluteImageUrl } from './utils/seo';
import { injectValidatedJsonLd, removeValidatedJsonLd } from './utils/schemaValidator';
import { useCoreWebVitals } from './hooks/useCoreWebVitals';

const ALL_CATEGORIES: CategoryType[] = [
  'World',
  'Politics',
  'Business',
  'Technology',
  'Science',
  'Health',
  'Defense',
  'Environment',
  'Sports',
  'Entertainment',
  'Videos',
  'Photo Stories',
  'Opinion',
];

function getCategorySlug(category: string): string {
  return category.toLowerCase().replace(/\s+/g, '-');
}

function getCategoryFromParam(raw: string): CategoryType | null {
  const normalized = decodeURIComponent(raw).trim().toLowerCase();
  return (
    ALL_CATEGORIES.find(
      (cat) => cat.toLowerCase() === normalized || getCategorySlug(cat) === normalized,
    ) || null
  );
}

function setMetaTag(name: string, content: string, isProperty = false) {
  const attr = isProperty ? 'property' : 'name';
  let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalTag(url: string) {
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', url);

  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((alt) => {
    alt.setAttribute('href', url);
  });
}

const MainLayout: React.FC = () => {
  const {
    activeView,
    setActiveView,
    selectedCategory,
    setSelectedCategory,
    homepageConfig,
    selectedArticleId,
    setSelectedArticleId,
    policyPageSlug,
    selectedAuthorId,
    viewArticle,
    viewCategory,
    viewPolicy,
    viewAuthor,
    articles,
    isLoginModalOpen,
    setIsLoginModalOpen,
    isBookmarksModalOpen,
    isAuthenticated,
    currentLanguage,
  } = useNews();

  const [routeInitialized, setRouteInitialized] = useState(false);
  const articlesRef = useRef(articles);
  articlesRef.current = articles;

  // Track Core Web Vitals (LCP, FID/INP, CLS, FCP, TTFB) & report to logging service
  useCoreWebVitals();

  // 1. Initial URL routing from Clean Paths & Legacy Query Params on Mount + Popstate
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const applyLocationRoute = () => {
      const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
      const params = new URLSearchParams(window.location.search);
      const currentArticles = articlesRef.current;

      const articleMatch = cleanPath.match(/^\/article\/([^/]+)$/);
      if (articleMatch) {
        const targetId = decodeURIComponent(articleMatch[1]);
        const art = currentArticles.find((a) => a.id === targetId || a.slug === targetId);
        viewArticle(art ? art.id : targetId);
        return;
      }

      const categoryMatch = cleanPath.match(/^\/category\/([^/]+)$/);
      if (categoryMatch) {
        const cat = getCategoryFromParam(categoryMatch[1]);
        if (cat) {
          viewCategory(cat);
          return;
        }
      }

      const policyMatch = cleanPath.match(/^\/policy\/([^/]+)$/);
      if (policyMatch) {
        viewPolicy(decodeURIComponent(policyMatch[1]));
        return;
      }

      const authorMatch = cleanPath.match(/^\/author\/([^/]+)$/);
      if (authorMatch) {
        viewAuthor(decodeURIComponent(authorMatch[1]));
        return;
      }

      const articleParam = params.get('article');
      const catParam = params.get('cat');
      const viewParam = params.get('view');
      const policyParam = params.get('policy');
      const authorParam = params.get('author');

      if (articleParam) {
        const art = currentArticles.find((a) => a.id === articleParam || a.slug === articleParam);
        viewArticle(art ? art.id : articleParam);
        return;
      }
      if (catParam) {
        const cat = getCategoryFromParam(catParam);
        viewCategory((cat || catParam) as CategoryType);
        return;
      }
      if (policyParam) {
        viewPolicy(policyParam);
        return;
      }
      if (authorParam) {
        viewAuthor(authorParam);
        return;
      }
      if (viewParam === 'seo') {
        setActiveView('seo');
        return;
      }
      if (viewParam === 'cms') {
        setActiveView('cms');
        return;
      }
      if (viewParam === 'submit') {
        setActiveView('submit');
        return;
      }

      setSelectedCategory('All');
      setSelectedArticleId(null);
      setActiveView('home');
    };

    applyLocationRoute();
    setRouteInitialized(true);

    window.addEventListener('popstate', applyLocationRoute);
    return () => window.removeEventListener('popstate', applyLocationRoute);
  }, []);

  // 2. Clean Browser URL Synchronization for Deep Linking & Googlebot Indexing
  useEffect(() => {
    if (!routeInitialized || typeof window === 'undefined') return;

    let targetRelativeUrl = '/';

    if (activeView === 'article' && selectedArticleId) {
      targetRelativeUrl = `/article/${encodeURIComponent(selectedArticleId)}`;
    } else if (activeView === 'home' && selectedCategory !== 'All') {
      targetRelativeUrl = `/category/${encodeURIComponent(getCategorySlug(selectedCategory))}`;
    } else if (activeView === 'seo') {
      targetRelativeUrl = '/?view=seo';
    } else if (activeView === 'cms') {
      targetRelativeUrl = '/?view=cms';
    } else if (activeView === 'submit') {
      targetRelativeUrl = '/?view=submit';
    } else if (activeView === 'policy' && policyPageSlug) {
      targetRelativeUrl = `/policy/${encodeURIComponent(policyPageSlug)}`;
    } else if (activeView === 'author' && selectedAuthorId) {
      targetRelativeUrl = `/author/${encodeURIComponent(selectedAuthorId)}`;
    }

    const currentRelativeUrl = `${window.location.pathname.replace(/\/+$/, '') || '/'}${window.location.search}`;
    if (currentRelativeUrl !== targetRelativeUrl) {
      window.history.replaceState(
        { activeView, selectedArticleId, selectedCategory },
        '',
        targetRelativeUrl,
      );
    }
  }, [routeInitialized, activeView, selectedArticleId, selectedCategory, policyPageSlug, selectedAuthorId]);

  // 3. Dynamic Full Head SEO, OpenGraph, Twitter Cards & JSON-LD Schemas for Google Search & Discover
  useEffect(() => {
    const siteUrl = getSiteUrl();
    const isInternalView = activeView === 'cms' || activeView === 'seo' || activeView === 'submit';

    setMetaTag(
      'robots',
      isInternalView
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    );
    setMetaTag(
      'googlebot',
      isInternalView
        ? 'noindex, nofollow'
        : 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
    );

    const clampDesc = (raw: string, maxLen = 158) => {
      const clean = raw.replace(/\s+/g, ' ').trim();
      if (clean.length <= maxLen) return clean;
      const sliced = clean.slice(0, maxLen - 1);
      const lastSpace = sliced.lastIndexOf(' ');
      return `${(lastSpace > 90 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
    };

    if (activeView === 'article' && selectedArticleId) {
      const art = articles.find((a) => a.id === selectedArticleId);
      if (art) {
        const pageTitle = `${art.seoTitle || art.title} – The Global Meridian`;
        const pageDesc = clampDesc(art.seoDescription || art.summary);
        const canonicalUrl = `${siteUrl}/article/${encodeURIComponent(art.id)}`;
        const heroImg = resolveAbsoluteImageUrl(
          art.featuredImage?.url || '/assets/news/art-184-fed-rate-wallstreet.jpg',
          siteUrl,
        );
        const imgAlt = art.featuredImage?.caption || art.title;

        document.title = pageTitle;
        setMetaTag('description', pageDesc);
        setMetaTag('news_keywords', art.tags.join(', '));
        setMetaTag('og:title', pageTitle, true);
        setMetaTag('og:description', pageDesc, true);
        setMetaTag('og:image', heroImg, true);
        setMetaTag('og:image:secure_url', heroImg, true);
        setMetaTag('og:image:alt', imgAlt, true);
        setMetaTag('og:url', canonicalUrl, true);
        setMetaTag('og:type', 'article', true);
        setMetaTag('article:published_time', art.publishedAt, true);
        setMetaTag('article:modified_time', art.updatedAt || art.publishedAt, true);
        setMetaTag('article:section', art.category, true);
        setMetaTag('twitter:url', canonicalUrl);
        setMetaTag('twitter:title', pageTitle);
        setMetaTag('twitter:description', pageDesc);
        setMetaTag('twitter:image', heroImg);
        setMetaTag('twitter:image:alt', imgAlt);
        setCanonicalTag(canonicalUrl);

        // Inject validated dynamic JSON-LD NewsArticle, Breadcrumbs & FAQPage schemas (Google Rich Results & AI Search compliant)
        injectValidatedJsonLd('newsarticle-schema', generateNewsArticleJsonLd(art, siteUrl));
        injectValidatedJsonLd('breadcrumbs-schema', generateBreadcrumbJsonLd(art, siteUrl));
        injectValidatedJsonLd('faq-schema', generateArticleFaqJsonLd(art));
        return;
      }
    }

    let defaultTitle = 'The Global Meridian – Breaking US, Europe & World News';
    let defaultDesc =
      'Independent US, UK, European Union & global breaking news covering Washington, Brussels, London, Wall Street, defense, AI technology, and climate policy.';
    let defaultCanonical = `${siteUrl}/`;
    let breadcrumbItems: Array<{ name: string; item: string }> | null = null;

    if (activeView === 'policy' && policyPageSlug) {
      defaultCanonical = `${siteUrl}/policy/${encodeURIComponent(policyPageSlug)}`;
      const policyTitles: Record<string, string> = {
        'editorial-policy': 'Editorial Policy & Verification Standards – The Global Meridian',
        'fact-checking': 'Fact-Checking & Verification Protocol – The Global Meridian',
        'corrections-policy': 'Corrections & Accuracy Policy – The Global Meridian',
        'about-us': 'About The Global Meridian – International Newsroom',
        'privacy-policy': 'Privacy Policy – The Global Meridian',
        'terms-of-service': 'Terms of Service – The Global Meridian',
        contact: 'Contact & Press Bureau – The Global Meridian',
        'cookie-policy': 'Cookie & Preference Policy – The Global Meridian',
      };
      defaultTitle = policyTitles[policyPageSlug] || 'Editorial Standards – The Global Meridian';
      breadcrumbItems = [
        { name: 'Home', item: `${siteUrl}/` },
        { name: defaultTitle.split(' – ')[0], item: defaultCanonical },
      ];
    } else if (activeView === 'author' && selectedAuthorId) {
      defaultCanonical = `${siteUrl}/author/${encodeURIComponent(selectedAuthorId)}`;
      defaultTitle = 'Correspondent Profile – The Global Meridian';
      breadcrumbItems = [
        { name: 'Home', item: `${siteUrl}/` },
        { name: 'Correspondents', item: defaultCanonical },
      ];
    } else if (selectedCategory && selectedCategory !== 'All') {
      defaultTitle = `${selectedCategory} News – US, Europe & Global | The Global Meridian`;
      defaultDesc = clampDesc(
        `Latest verified ${selectedCategory} breaking news, policy briefings, and analysis from The Global Meridian across the United States, United Kingdom, European Union, and worldwide.`,
      );
      defaultCanonical = `${siteUrl}/category/${encodeURIComponent(getCategorySlug(selectedCategory))}`;
      breadcrumbItems = [
        { name: 'Home', item: `${siteUrl}/` },
        { name: selectedCategory, item: defaultCanonical },
      ];
    }

    const defaultImg = `${siteUrl}/assets/news/art-184-fed-rate-wallstreet.jpg`;
    const defaultImgAlt = 'The Global Meridian international breaking news coverage across the United States, Europe, and global bureaus';

    document.title = defaultTitle;
    setMetaTag('description', defaultDesc);
    setMetaTag('og:title', defaultTitle, true);
    setMetaTag('og:description', defaultDesc, true);
    setMetaTag('og:image', defaultImg, true);
    setMetaTag('og:image:secure_url', defaultImg, true);
    setMetaTag('og:image:alt', defaultImgAlt, true);
    setMetaTag('og:url', defaultCanonical, true);
    setMetaTag('og:type', 'website', true);
    setMetaTag('twitter:url', defaultCanonical);
    setMetaTag('twitter:title', defaultTitle);
    setMetaTag('twitter:description', defaultDesc);
    setMetaTag('twitter:image', defaultImg);
    setMetaTag('twitter:image:alt', defaultImgAlt);
    setCanonicalTag(defaultCanonical);

    ['article:published_time', 'article:modified_time', 'article:section'].forEach((prop) => {
      const el = document.querySelector(`meta[property="${prop}"]`);
      if (el) el.remove();
    });

    // Inject validated WebSite schema for SearchBox rich snippets
    injectValidatedJsonLd('google-website-schema', generateWebSiteJsonLd(siteUrl));

    if (breadcrumbItems) {
      injectValidatedJsonLd('breadcrumbs-schema', {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems.map((el, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: el.name,
          item: el.item,
        })),
      });
    } else {
      removeValidatedJsonLd('breadcrumbs-schema');
    }

    removeValidatedJsonLd('newsarticle-schema');
    removeValidatedJsonLd('faq-schema');
  }, [activeView, selectedArticleId, selectedCategory, policyPageSlug, selectedAuthorId, articles]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 selection:bg-red-100 selection:text-red-950">
      {/* 1. Masthead and Navigation Header */}
      <Header />

      {/* Top Header Leaderboard Ad Banner */}
      <div className="max-w-7xl mx-auto px-4 mt-2 mb-1 w-full">
        <AdBanner position="header_top" />
      </div>

      {/* 2. Breaking News Ticker */}
      <BreakingTicker />

      {/* 3. Main View Router */}
      <main className="flex-1">
        {activeView === 'home' && (
          <div className="max-w-7xl mx-auto px-4 py-6">
            {selectedCategory === 'All' ? (
              <>
                {/* Hero section */}
                <HeroGrid />

                {/* Latest Real-Time Feed */}
                <LatestFeed />

                {/* Mid-Homepage Sponsor Banner with Lazy Loading */}
                <LazyBoundary minHeight="90px" rootMargin="150px">
                  <AdBanner position="home_middle" className="my-8" />
                </LazyBoundary>

                {/* Curated Thematic Sections from Homepage Manager */}
                {homepageConfig.sections
                  .filter((sec) => sec.visible && sec.category)
                  .map((sec) => (
                    <LazyBoundary key={sec.id} minHeight="300px" rootMargin="200px">
                      <CategorySection
                        category={sec.category!}
                        limit={sec.limit}
                      />
                    </LazyBoundary>
                  ))}

                {/* Video Dispatch & Broadcasts (Lazy Loaded) */}
                <LazyBoundary minHeight="350px" rootMargin="250px">
                  <Suspense fallback={null}>
                    <VideoReportsSection />
                  </Suspense>
                </LazyBoundary>

                {/* Visual Photo Stories (Lazy Loaded) */}
                <LazyBoundary minHeight="320px" rootMargin="250px">
                  <Suspense fallback={null}>
                    <PhotoStoriesSection />
                  </Suspense>
                </LazyBoundary>
              </>
            ) : (
              /* Specific Category Filter View */
              <div className="py-4">
                <CategorySection category={selectedCategory} limit={12} />
              </div>
            )}
          </div>
        )}

        {/* Article Reader Page */}
        {activeView === 'article' && (
          <Suspense fallback={<div className="max-w-4xl mx-auto px-4 py-12 text-center text-sm text-slate-500">Loading dispatch...</div>}>
            <ArticleView />
          </Suspense>
        )}

        {/* Newsroom CMS Studio */}
        {activeView === 'cms' && (
          <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-center text-sm text-slate-500">Loading studio...</div>}>
            <AdminDashboard />
          </Suspense>
        )}

        {/* Policy & About & Author Pages */}
        {(activeView === 'policy' || activeView === 'author') && (
          <Suspense fallback={<div className="max-w-4xl mx-auto px-4 py-12 text-center text-sm text-slate-500">Loading page...</div>}>
            <PolicyPages />
          </Suspense>
        )}
      </main>

      {/* Modals & Overlays */}
      {activeView === 'submit' && (
        <Suspense fallback={null}>
          <SubmitNewsModal />
        </Suspense>
      )}
      {activeView === 'search' && (
        <Suspense fallback={null}>
          <SearchModal />
        </Suspense>
      )}
      {activeView === 'seo' && (
        isAuthenticated ? (
          <Suspense fallback={null}>
            <SeoModal />
          </Suspense>
        ) : (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl p-6 max-w-md w-full text-center space-y-4 shadow-2xl animate-in zoom-in-95">
              <div className="w-14 h-14 bg-red-50 text-red-700 rounded-full flex items-center justify-center mx-auto border border-red-100 text-2xl">
                🔒
              </div>
              <h3 className="font-serif-headline text-xl font-bold text-slate-900">
                {currentLanguage === 'bn' ? 'এডমিন অনুমোদন প্রয়োজন' : 'Admin Access Required'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {currentLanguage === 'bn'
                  ? 'গুগল সার্চ কনসোল, সাইটম্যাপ ও এসইও ইন্টারনাল ম্যানেজমেন্ট শুধুমাত্র অনুমোদিত এডমিন ও গুগল ক্রলারের জন্য সংরক্ষিত। সাধারণ দর্শকদের জন্য এটি উন্মুক্ত নয়।'
                  : 'Google Search Console, Discover, and Sitemap internals are reserved for authorized newsroom administrators and search engine bots.'}
              </p>
              <div className="flex gap-2 justify-center pt-2">
                <button
                  onClick={() => setActiveView('home')}
                  className="px-4 py-2 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-semibold cursor-pointer"
                >
                  {currentLanguage === 'bn' ? 'প্রধান পাতায় ফিরুন' : 'Back to News'}
                </button>
                <button
                  onClick={() => {
                    setActiveView('home');
                    setIsLoginModalOpen(true);
                  }}
                  className="px-4 py-2 text-xs bg-red-700 hover:bg-red-800 text-white rounded font-bold cursor-pointer"
                >
                  {currentLanguage === 'bn' ? 'এডমিন লগইন' : 'Admin Login'}
                </button>
              </div>
            </div>
          </div>
        )
      )}

      {isLoginModalOpen && (
        <Suspense fallback={null}>
          <AdminLoginModal
            isOpen={isLoginModalOpen}
            onClose={() => setIsLoginModalOpen(false)}
          />
        </Suspense>
      )}

      {/* Reader Saved Articles / Bookmarks Modal */}
      {isBookmarksModalOpen && (
        <Suspense fallback={null}>
          <BookmarksModal />
        </Suspense>
      )}

      {/* Floating Reader / Admin Mode Switcher */}
      <AdminFloatingBar />

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <NewsProvider>
      <MainLayout />
    </NewsProvider>
  );
}
