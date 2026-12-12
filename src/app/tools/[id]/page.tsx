import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ToolDetailView } from '@/components/tool-detail';
import { getTool, tools } from '@/lib/registry';

interface ToolPageProps {
  params: Promise<{ id: string }>;
}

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
    },
  };
}

export default async function ToolPage({ params }: ToolPageProps) {
  const { id } = await params;
  const tool = getTool(id);
  if (!tool) notFound();

  return <ToolDetailView tool={tool} />;
}
