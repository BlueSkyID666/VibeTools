import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { GoConfirmView } from '@/components/go-confirm';
import { getTool, tools } from '@/lib/registry';

interface GoPageProps {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return tools.filter((tool) => tool.kind === 'web').map((tool) => ({ id: tool.id }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: GoPageProps): Promise<Metadata> {
  const { id } = await params;
  const tool = getTool(id);
  return {
    title: tool ? `离开 VibeTools · ${tool.name}` : '离开 VibeTools',
    robots: { index: false, follow: false },
  };
}

export default async function GoPage({ params }: GoPageProps) {
  const { id } = await params;
  const tool = getTool(id);
  if (!tool || tool.kind !== 'web' || !tool.web) notFound();

  return <GoConfirmView tool={tool} />;
}
