interface AssetsFetcher {
  fetch(input: Request | string): Promise<Response>;
}

interface Env {
  ASSETS: AssetsFetcher;
}

const SEO_ROBOTS_HEADER =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

function withSeoHeaders(response: Response, noindex = false, canonicalUrl?: string, pathname = '/'): Response {
  const contentType = response.headers.get('content-type') || '';
  const headers = new Headers(response.headers);

  if (
    pathname.startsWith('/assets/') ||
    pathname === '/logo.png' ||
    pathname.startsWith('/favicon') ||
    pathname === '/apple-touch-icon.png'
  ) {
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    headers.set('Access-Control-Allow-Origin', '*');
    headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  if (
    pathname === '/.well-known/ard.json' ||
    pathname.endsWith('.json')
  ) {
    headers.set('Content-Type', 'application/json; charset=utf-8');
    headers.set('Access-Control-Allow-Origin', '*');
    headers.set('Cache-Control', 'public, max-age=300, s-maxage=1800, stale-while-revalidate=3600');
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  if (
    pathname === '/sitemap.xml' ||
    pathname === '/news-sitemap.xml' ||
    pathname === '/rss.xml' ||
    pathname === '/robots.txt' ||
    pathname === '/llms.txt'
  ) {
    headers.set('Cache-Control', 'public, max-age=300, s-maxage=1800, stale-while-revalidate=3600');
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  if (!contentType.includes('text/html')) {
    return response;
  }

  headers.set('X-Robots-Tag', noindex ? 'noindex, nofollow' : SEO_ROBOTS_HEADER);
  headers.set('Content-Language', 'en-US, en');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set(
    'Cache-Control',
    noindex
      ? 'no-store'
      : 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
  );
  if (!noindex && canonicalUrl) {
    headers.set('Link', `<${canonicalUrl}>; rel="canonical"`);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

const CANONICAL_ORIGIN = 'https://the-global-meridian.incognito120120.workers.dev';

const ARD_MANIFEST = {
  schema_version: '1.0',
  name: 'The Global Meridian',
  description:
    'Independent international digital newsroom delivering verified US, UK, European Union, and global breaking news, analysis, and bilingual (English/Bengali) reporting.',
  url: `${CANONICAL_ORIGIN}/`,
  publisher: {
    name: 'The Global Meridian',
    url: `${CANONICAL_ORIGIN}/`,
    email: 'newsdesk@meridian-news.org',
  },
  languages: ['en-US', 'en-GB', 'en', 'bn'],
  resources: [
    {
      name: 'llms-index',
      type: 'llms-txt',
      url: `${CANONICAL_ORIGIN}/llms.txt`,
      media_type: 'text/plain',
      description: 'Machine-readable directory of top bureaus, editorial trust pages, and latest verified dispatches.',
    },
    {
      name: 'mrss-feed',
      type: 'rss',
      url: `${CANONICAL_ORIGIN}/rss.xml`,
      media_type: 'application/rss+xml',
      description: 'Full Media RSS (MRSS) syndication feed with timestamps, author credits, and 1400x788 imagery.',
    },
    {
      name: 'sitemap',
      type: 'sitemap',
      url: `${CANONICAL_ORIGIN}/sitemap.xml`,
      media_type: 'application/xml',
      description: 'Primary XML and Google Image Sitemap covering all published articles, categories, and authors.',
    },
    {
      name: 'news-sitemap',
      type: 'google-news-sitemap',
      url: `${CANONICAL_ORIGIN}/news-sitemap.xml`,
      media_type: 'application/xml',
      description: 'Google News Sitemap highlighting breaking and recent dispatches.',
    },
    {
      name: 'opensearch',
      type: 'opensearch',
      url: `${CANONICAL_ORIGIN}/opensearch.xml`,
      media_type: 'application/opensearchdescription+xml',
      description: 'OpenSearch descriptor for querying Global Meridian dispatches.',
    },
    {
      name: 'robots',
      type: 'robots-txt',
      url: `${CANONICAL_ORIGIN}/robots.txt`,
      media_type: 'text/plain',
      description: 'Crawler directives for Search, News, Discover, and AI answer engines.',
    },
  ],
  trust_policies: {
    about: `${CANONICAL_ORIGIN}/policy/about-us`,
    editorial_policy: `${CANONICAL_ORIGIN}/policy/editorial-policy`,
    fact_checking: `${CANONICAL_ORIGIN}/policy/fact-checking`,
    corrections: `${CANONICAL_ORIGIN}/policy/corrections-policy`,
    privacy: `${CANONICAL_ORIGIN}/policy/privacy-policy`,
    contact: `${CANONICAL_ORIGIN}/policy/contact`,
  },
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cleanPath = url.pathname.replace(/\/+$/, '') || '/';

    if (cleanPath === '/.well-known/ard.json') {
      return new Response(JSON.stringify(ARD_MANIFEST, null, 2), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=300, s-maxage=1800, stale-while-revalidate=3600',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    if (cleanPath === '/api/vitals') {
      return new Response(null, { status: 204 });
    }

    const viewParam = url.searchParams.get('view');
    const isInternalView = viewParam === 'cms' || viewParam === 'seo' || viewParam === 'submit';

    // Handle legacy query-parameter article, category, policy, and author URLs
    // by serving the corresponding pre-rendered static HTML directly (HTTP 200)
    // so Googlebot always receives full unique metadata, JSON-LD, and canonical tags.
    if (cleanPath === '/') {
      const articleParam = url.searchParams.get('article');
      if (articleParam) {
        const targetPath = `/article/${encodeURIComponent(articleParam)}`;
        const target = new URL(targetPath, url.origin);
        const res = await env.ASSETS.fetch(new Request(target.toString(), request));
        if (res.ok) return withSeoHeaders(res, false, `${CANONICAL_ORIGIN}${targetPath}`, targetPath);
      }

      const catParam = url.searchParams.get('cat');
      if (catParam) {
        const slug = catParam.toLowerCase().replace(/\s+/g, '-');
        const targetPath = `/category/${encodeURIComponent(slug)}`;
        const target = new URL(targetPath, url.origin);
        const res = await env.ASSETS.fetch(new Request(target.toString(), request));
        if (res.ok) return withSeoHeaders(res, false, `${CANONICAL_ORIGIN}${targetPath}`, targetPath);
      }

      const policyParam = url.searchParams.get('policy');
      if (policyParam) {
        const targetPath = `/policy/${encodeURIComponent(policyParam)}`;
        const target = new URL(targetPath, url.origin);
        const res = await env.ASSETS.fetch(new Request(target.toString(), request));
        if (res.ok) return withSeoHeaders(res, false, `${CANONICAL_ORIGIN}${targetPath}`, targetPath);
      }

      const authorParam = url.searchParams.get('author');
      if (authorParam) {
        const targetPath = `/author/${encodeURIComponent(authorParam)}`;
        const target = new URL(targetPath, url.origin);
        const res = await env.ASSETS.fetch(new Request(target.toString(), request));
        if (res.ok) return withSeoHeaders(res, false, `${CANONICAL_ORIGIN}${targetPath}`, targetPath);
      }
    }

    const isKnownCanonicalRoute =
      cleanPath === '/' ||
      cleanPath.startsWith('/article/') ||
      cleanPath.startsWith('/category/') ||
      cleanPath.startsWith('/policy/') ||
      cleanPath.startsWith('/author/');

    const canonicalUrl =
      !isInternalView && isKnownCanonicalRoute
        ? `${CANONICAL_ORIGIN}${cleanPath === '/' ? '/' : cleanPath}`
        : undefined;

    const assetResponse = await env.ASSETS.fetch(request);
    return withSeoHeaders(assetResponse, isInternalView, canonicalUrl, cleanPath);
  },
};
