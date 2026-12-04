import { Article } from '../types/news';
import { calculateArticleWordCount, getArticleReadingStats } from './readingTime';

export function getSiteUrl(): string {
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  return 'https://the-global-meridian.incognito120120.workers.dev';
}

export function resolveAbsoluteImageUrl(url: string, customSiteUrl?: string): string {
  if (!url) return url;
  if (/^https?:\/\//i.test(url)) return url;
  const base = (customSiteUrl || getSiteUrl()).replace(/\/+$/, '');
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
}

export function clampHeadline(text: string, maxLen = 110): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 60 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

export function generateNewsArticleJsonLd(article: Article, customSiteUrl?: string): object {
  const siteUrl = customSiteUrl || getSiteUrl();
  const permalink = `${siteUrl}/article/${encodeURIComponent(article.id)}`;

  const rawImg = article.featuredImage?.url || '/assets/news/art-160-ai-encryption-pqc-warning.jpg';
  const baseImg = resolveAbsoluteImageUrl(rawImg, siteUrl);
  const isUnsplash = baseImg.includes('images.unsplash.com');

  // Google Discover requires high-resolution images (min 1200px wide)
  const imageObjects: Array<string | { '@type': 'ImageObject'; url: string; width: number; height: number }> = [
    {
      '@type': 'ImageObject' as const,
      url: baseImg,
      width: 1400,
      height: 788,
    },
    ...(isUnsplash
      ? [
          baseImg.includes('?') ? `${baseImg}&ar=16:9&fit=crop` : `${baseImg}?ar=16:9&fit=crop`,
          baseImg.includes('?') ? `${baseImg}&ar=4:3&fit=crop` : `${baseImg}?ar=4:3&fit=crop`,
          baseImg.includes('?') ? `${baseImg}&ar=1:1&fit=crop` : `${baseImg}?ar=1:1&fit=crop`,
        ]
      : []),
    ...(article.additionalImages || []).map((img) => resolveAbsoluteImageUrl(img.url, siteUrl)),
  ].filter(Boolean);

  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': permalink,
    },
    headline: clampHeadline(article.seoTitle || article.title, 110),
    alternativeHeadline: article.title !== (article.seoTitle || article.title) ? article.title : (article.title_bn || article.title),
    description: article.seoDescription || article.summary,
    image: imageObjects,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt || article.publishedAt,
    author: {
      '@type': 'Person',
      name: article.author.name,
      jobTitle: article.author.title,
      url: `${siteUrl}/author/${encodeURIComponent(article.author.id)}`,
    },
    publisher: {
      '@type': 'NewsMediaOrganization',
      name: 'The Global Meridian',
      url: siteUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${siteUrl}/logo.png`,
        width: 600,
        height: 60,
      },
      masthead: `${siteUrl}/policy/about-us`,
      publishingPrinciples: `${siteUrl}/policy/editorial-policy`,
      correctionsPolicy: `${siteUrl}/policy/corrections-policy`,
      verificationFactCheckingPolicy: `${siteUrl}/policy/fact-checking`,
      ethicsPolicy: `${siteUrl}/policy/editorial-policy`,
      areaServed: ['United States', 'United Kingdom', 'European Union', 'Canada', 'North America', 'Europe', 'Middle East', 'Asia-Pacific', 'Africa'],
      availableLanguage: ['English', 'Bengali'],
    },
    isAccessibleForFree: 'True',
    articleSection: article.category,
    keywords: article.tags.join(', '),
    inLanguage: 'en-US',
    dateline: article.location,
    wordCount: calculateArticleWordCount(article, article.originalLanguage),
    timeRequired: getArticleReadingStats(article, article.originalLanguage).isoDuration,
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['h1', '.article-lead-summary'],
    },
  };
}

export function generateBreadcrumbJsonLd(article: Article, customSiteUrl?: string): object {
  const siteUrl = customSiteUrl || getSiteUrl();
  const categorySlug = article.category.toLowerCase().replace(/\s+/g, '-');
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${siteUrl}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: article.category,
        item: `${siteUrl}/category/${encodeURIComponent(categorySlug)}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: article.title,
        item: `${siteUrl}/article/${encodeURIComponent(article.id)}`,
      },
    ],
  };
}

export function generateArticleFaqJsonLd(article: Article): object {
  const publishedDate = article.publishedAt.split('T')[0];
  const leadParagraph = article.blocks.find((b) => b.type === 'paragraph');
  const keyContext = leadParagraph?.text || article.summary;
  const sourceNote = article.source
    ? `This dispatch cites ${article.source} and covers ${article.tags.join(', ')}.`
    : `Verified by The Global Meridian ${article.category} desk across ${article.tags.join(', ')}.`;

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `What is the core development in "${article.title}"?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `${article.summary} ${keyContext}`.trim(),
        },
      },
      {
        '@type': 'Question',
        name: `When and where was this ${article.category} report filed?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Filed from ${article.location} on ${publishedDate} by ${article.author.name} (${article.author.title}) for The Global Meridian.`,
        },
      },
      {
        '@type': 'Question',
        name: `What sources verify this report?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: sourceNote,
        },
      },
    ],
  };
}

export function generateWebSiteJsonLd(customSiteUrl?: string): object {
  const siteUrl = customSiteUrl || getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'The Global Meridian',
    alternateName: [
      'The Global Meridian News',
      'Global Meridian',
      'দ্য গ্লোবাল মেরিডিয়ান',
      'Meridian News Wire',
    ],
    description: 'Independent US, UK, European Union & global breaking news covering Washington, Brussels, London, Wall Street, defense, AI technology, and climate policy.',
    url: siteUrl,
    inLanguage: ['en-US', 'en-GB', 'en', 'bn'],
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrl}/?search={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

const SITEMAP_CATEGORIES = [
  'world',
  'politics',
  'business',
  'technology',
  'science',
  'health',
  'defense',
  'environment',
  'sports',
  'entertainment',
  'videos',
  'photo-stories',
  'opinion',
];

const SITEMAP_POLICIES = [
  'editorial-policy',
  'fact-checking',
  'corrections-policy',
  'about-us',
  'privacy-policy',
  'terms-of-service',
  'contact',
  'cookie-policy',
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateSitemapXml(articles: Article[], customSiteUrl?: string): string {
  const siteUrl = customSiteUrl || getSiteUrl();
  const published = articles.filter((a) => a.status === 'published');
  const latestDate = published[0]
    ? (published[0].updatedAt || published[0].publishedAt).split('T')[0]
    : new Date().toISOString().split('T')[0];

  const categoryUrls = SITEMAP_CATEGORIES.map(
    (slug) => `  <url>
    <loc>${siteUrl}/category/${encodeURIComponent(slug)}</loc>
    <lastmod>${latestDate}</lastmod>
    <changefreq>hourly</changefreq>
    <priority>0.9</priority>
  </url>`
  ).join('\n');

  const authorIds = Array.from(new Set(published.map((a) => a.author?.id).filter(Boolean)));
  const authorUrls = authorIds
    .map(
      (id) => `  <url>
    <loc>${siteUrl}/author/${encodeURIComponent(id)}</loc>
    <lastmod>${latestDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>`
    )
    .join('\n');

  const policyUrls = SITEMAP_POLICIES.map(
    (slug) => `  <url>
    <loc>${siteUrl}/policy/${encodeURIComponent(slug)}</loc>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>`
  ).join('\n');

  const urls = published
    .map((a) => {
      const imgUrl = resolveAbsoluteImageUrl(
        a.featuredImage?.url || '/assets/news/art-160-ai-encryption-pqc-warning.jpg',
        siteUrl,
      );
      const imgTitle = escapeXml(clampHeadline(a.seoTitle || a.title, 110));
      const imgCaption = escapeXml(a.featuredImage?.caption || a.summary);
      return `  <url>
    <loc>${siteUrl}/article/${encodeURIComponent(a.id)}</loc>
    <lastmod>${a.updatedAt || a.publishedAt}</lastmod>
    <changefreq>daily</changefreq>
    <priority>${a.isFeatured ? '1.0' : '0.8'}</priority>
    <image:image>
      <image:loc>${escapeXml(imgUrl)}</image:loc>
      <image:title>${imgTitle}</image:title>
      <image:caption>${imgCaption}</image:caption>
    </image:image>
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${siteUrl}/</loc>
    <lastmod>${latestDate}</lastmod>
    <changefreq>always</changefreq>
    <priority>1.0</priority>
  </url>
${categoryUrls}
${urls}
${authorUrls}
${policyUrls}
</urlset>`;
}

export function generateGoogleNewsSitemapXml(articles: Article[], customSiteUrl?: string): string {
  const siteUrl = customSiteUrl || getSiteUrl();
  const published = articles
    .filter((a) => a.status === 'published')
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  // Google News Sitemap guidelines require articles published within the last 48 hours
  const newestTimestamp = published[0] ? Date.parse(published[0].publishedAt) : Date.now();
  const cutoffTimestamp = newestTimestamp - 48 * 60 * 60 * 1000;
  const recentNews = published.filter((a) => Date.parse(a.publishedAt) >= cutoffTimestamp);
  const newsEntries = recentNews.length > 0 ? recentNews : published.slice(0, 15);

  const items = newsEntries
    .map(
      (a) => `  <url>
    <loc>${siteUrl}/article/${encodeURIComponent(a.id)}</loc>
    <news:news>
      <news:publication>
        <news:name>The Global Meridian</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${a.publishedAt}</news:publication_date>
      <news:title><![CDATA[${clampHeadline(a.seoTitle || a.title, 110)}]]></news:title>
      <news:keywords><![CDATA[${a.tags.join(', ')}]]></news:keywords>
    </news:news>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${items}
</urlset>`;
}

export function generateRssFeedXml(articles: Article[], customSiteUrl?: string): string {
  const siteUrl = customSiteUrl || getSiteUrl();
  const published = articles.filter((a) => a.status === 'published');
  const items = published
    .map((a) => {
      const imgUrl = resolveAbsoluteImageUrl(
        a.featuredImage?.url || '/assets/news/art-160-ai-encryption-pqc-warning.jpg',
        siteUrl,
      );
      return `    <item>
      <title><![CDATA[${a.title}]]></title>
      <link>${siteUrl}/article/${encodeURIComponent(a.id)}</link>
      <guid isPermaLink="true">${siteUrl}/article/${encodeURIComponent(a.id)}</guid>
      <pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>
      <category><![CDATA[${a.category}]]></category>
      <description><![CDATA[${a.summary}]]></description>
      <dc:creator><![CDATA[${a.author.name}]]></dc:creator>
      <author>${a.author.email} (${a.author.name})</author>
      <enclosure url="${escapeXml(imgUrl)}" type="image/jpeg" length="${a.featuredImage.sizeBytes || 180000}" />
      <media:content url="${escapeXml(imgUrl)}" medium="image" type="image/jpeg" width="1400" height="788" />
      <media:title type="plain"><![CDATA[${a.title}]]></media:title>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>The Global Meridian – US, Europe &amp; World News Wire</title>
    <link>${siteUrl}</link>
    <description>Independent US, UK, European Union &amp; global breaking news covering Washington, Brussels, London, Wall Street, defense, AI technology, and climate policy.</description>
    <language>en-US</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`;
}

export function generateRobotsTxt(customSiteUrl?: string): string {
  const siteUrl = customSiteUrl || getSiteUrl();
  return `User-agent: *
Allow: /
Disallow: /api/
Disallow: /*?view=cms
Disallow: /*?view=seo
Disallow: /*?view=submit

# Google Search, Google Discover, Google Images & Google News
User-agent: Googlebot
Allow: /

User-agent: Googlebot-News
Allow: /

User-agent: Googlebot-Image
Allow: /

# Microsoft Bing, MSN & Apple Spotlight/News (US & Europe Traffic)
User-agent: Bingbot
Allow: /

User-agent: Applebot
Allow: /

# AI Answer Engines (ChatGPT Search, Perplexity, Claude)
User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
Sitemap: ${siteUrl}/news-sitemap.xml
`;
}
