import type { MetadataRoute } from 'next';

import { tools } from '@/lib/registry';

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
