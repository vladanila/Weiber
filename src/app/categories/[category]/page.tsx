import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryView } from "@/components/CategoryView";
import {
  CATEGORIES,
  getCategoryById,
  getToolsByCategory,
} from "@/data/catalog";

export function generateStaticParams() {
  return CATEGORIES.map((cat) => ({ category: cat.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category: id } = await params;
  const cat = getCategoryById(id);
  if (!cat) return { title: "Category" };
  return {
    title: `${cat.name} Tools`,
    description: cat.description,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: id } = await params;
  const cat = getCategoryById(id);
  if (!cat) notFound();

  const tools = getToolsByCategory(cat.id);
  return <CategoryView category={cat} tools={tools} />;
}
