import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { GOOGLE_SITE_VERIFICATION } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  verification: {
    google: GOOGLE_SITE_VERIFICATION,
  },
};

export default function RootRedirectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
