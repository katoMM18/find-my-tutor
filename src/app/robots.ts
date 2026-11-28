import { ROBOTS_DISALLOW, SITE_URL } from '@/shared/const/seo.const';

import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ROBOTS_DISALLOW },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
