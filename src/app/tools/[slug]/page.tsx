import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolWorkbench } from "@/components/ToolWorkbench";
import {
  TOOLS,
  getCategoryById,
  getToolBySlug,
  getToolsByCategory,
} from "@/data/catalog";

export function generateStaticParams() {
  return TOOLS.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) return { title: "Tool" };
  return {
    title: `${tool.name} — Local Browser Tool`,
    description: tool.description,
  };
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) notFound();

  const category = getCategoryById(tool.categoryId);
  if (!category) notFound();

  const relatedTools = getToolsByCategory(tool.categoryId).filter(
    (t) => t.slug !== tool.slug
  );

  return (
    <ToolWorkbench
      tool={tool}
      category={category}
      relatedTools={relatedTools}
    />
  );
}
