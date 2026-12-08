"use client";

import Link, { type LinkProps } from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";

type StudioLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> &
  LinkProps & {
    children: ReactNode;
  };

/**
 * Default-no-prefetch Link wrapper so static exports (`output: "export"`)
 * do not trigger unnecessary background RSC prefetch requests on hover.
 */
export function StudioLink({
  prefetch = false,
  children,
  ...rest
}: StudioLinkProps) {
  return (
    <Link prefetch={prefetch} {...rest}>
      {children}
    </Link>
  );
}
