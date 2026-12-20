import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "使い方",
  alternates: { canonical: "/help" },
  openGraph: { url: "/help" },
};

export default function HelpLayout({ children }: LayoutProps<"/help">) {
  return children;
}
