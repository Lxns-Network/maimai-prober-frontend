import React from "react";
import { PageTabs } from "./PageTabs.tsx";
import { PageHeader } from "./PageHeader.tsx";
import { PageRawContent } from "./PageRawContent.tsx";
import { NAVBAR_BREAKPOINT } from "@/components/Shell/Shell.tsx";
import { Helmet } from "react-helmet-async";

export interface PageProps {
  meta: {
    title: string;
    description?: string;
  };
  badge?: React.ReactNode;
  maxWidth?: number;
  backLink?: { to?: string; label: string };
  actions?: React.ReactNode;
  avatar?: React.ReactNode;
  tabs?: {
    id: string;
    name: React.ReactNode;
    children: React.ReactNode;
  }[];
  children?: React.ReactNode;
}

export const Page = (props: PageProps) => {
  return (
    <div
      style={
        {
          "--page-max-width": props.maxWidth
            ? `${props.maxWidth}px`
            : `calc(${NAVBAR_BREAKPOINT}px - var(--navbar-width))`,
        } as React.CSSProperties
      }
    >
      <Helmet defaultTitle="maimai DX 查分器" titleTemplate="%s | maimai DX 查分器">
        {props.meta.title && <title>{props.meta.title}</title>}
        {props.meta.description && <meta name="description" content={props.meta.description} />}
      </Helmet>

      <PageHeader {...props} />

      {props.tabs && <PageTabs {...props} />}

      {props.children && <PageRawContent {...props} />}
    </div>
  );
};
