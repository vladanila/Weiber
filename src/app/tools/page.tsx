import type { Metadata } from "next";
import { AllToolsDirectory } from "@/components/AllToolsDirectory";
import { TOOLS } from "@/data/catalog";

export const metadata: Metadata = {
  title: `All ${TOOLS.length} Tools — Weiber`,
  description:
    "Complete directory of all browser-local PDF, image, developer, data, security, and audio utilities in Weiber.",
};

export default function AllToolsPage() {
  return <AllToolsDirectory />;
}
