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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cleanPath = url.pathname.replace(/\/+$/, '') || '/';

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
