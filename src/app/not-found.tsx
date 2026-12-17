import { ArrowLeft } from "lucide-react";
import { StudioLink } from "@/components/StudioLink";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center py-20 text-center">
      <svg className="wb-missing" viewBox="0 0 340 160" fill="none" aria-label="404" role="img">
        <g stroke="currentColor" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round">
          <path d="M65 36L20 99h76M76 76v52M285 36l-45 63h76M296 76v52"/>
          <circle cx="169" cy="81" r="45" strokeDasharray="232 51" transform="rotate(-36 169 81)"/>
        </g>
        <path fill="var(--accent)" d="M164 76l93-69-44 94-10-34-39 9Zm38-17 28-29-46 33z" fillRule="evenodd"/>
      </svg>
      <h1 className="wb-title wb-tool-heading">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Check the address or search for a tool from the homepage.
      </p>
      <StudioLink
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
      >
        <ArrowLeft className="size-3.5" />
        Back home
      </StudioLink>
    </div>
  );
}
