import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ToolDetailView } from '@/components/tool-detail';
import { getTool, tools } from '@/lib/registry';

interface ToolPageProps {
  params: Promise<{ id: string }>;
}

const SITE_URL = 'https://vibetools.dev';

export function generateStaticParams() {
  return tools.map((tool) => ({ id: tool.id }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const { id } = await params;
  const tool = getTool(id);
  if (!tool) {
    return { title: '工具不存在' };
  }

  return {
    title: tool.name,
    description: tool.description,
    alternates: { canonical: tool.route },
    openGraph: {
      title: tool.name,
      description: tool.description,
      type: 'website',
      url: tool.route,
    },
  };
}

function relatedTools(id: string) {
  const tool = getTool(id);
  if (!tool) return [];

  const sameCategory = tools.filter(
    (candidate) => candidate.id !== tool.id && candidate.category === tool.category,
  );
  const featured = tools.filter(
    (candidate) => candidate.id !== tool.id && candidate.featured,
  );
  const others = tools.filter((candidate) => candidate.id !== tool.id);

  return (sameCategory.length > 0 ? sameCategory : featured.length > 0 ? featured : others).slice(
    0,
    3,
  );
}

export default async function ToolPage({ params }: ToolPageProps) {
  const { id } = await params;
  const tool = getTool(id);
  if (!tool) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': tool.kind === 'web' ? 'WebApplication' : 'SoftwareApplication',
    name: tool.name,
    description: tool.description,
    url: `${SITE_URL}${tool.route}`,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: tool.kind === 'download' ? 'Windows, macOS, Linux' : 'Any',
    ...(tool.status === 'stable' ? { softwareVersion: tool.version } : {}),
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'CNY' },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <ToolDetailView tool={tool} related={relatedTools(id)} />
    </>
  );
}
