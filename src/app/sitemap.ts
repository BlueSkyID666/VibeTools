import type { MetadataRoute } from 'next';

import { CATEGORY_LABELS, tools } from '@/lib/registry';

const SITE_URL = 'https://vibetools.dev';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${SITE_URL}/tools`,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/categories`,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    ...Object.keys(CATEGORY_LABELS).map((slug) => ({
      url: `${SITE_URL}/categories/${slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
    {
      url: `${SITE_URL}/standards`,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    ...tools.map((tool) => ({
      url: `${SITE_URL}${tool.route}`,
      changeFrequency: 'weekly' as const,
      priority: tool.featured ? 0.8 : 0.7,
    })),
  ];
}
