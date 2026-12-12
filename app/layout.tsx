import type { Metadata } from "next";
import "./globals.css";
import "./styles/site.css";
import "./styles/home.css";
import "./styles/article.css";
import "./styles/auth.css";
import "./styles/dashboard.css";
import "./styles/editor.css";
import "./styles/sdk.css";
import "./styles/lab.css";
import "./styles/external.css";
import "./styles/embed.css";

export const metadata: Metadata = {
  title: {
    default: "HumanOnly — evidence of human participation in publishing",
    template: "%s · HumanOnly",
  },
  description:
    "HumanOnly measures evidence of human participation in publishing — for authors and audiences. Evidence, not proof.",
  applicationName: "HumanOnly",
  openGraph: {
    title: "HumanOnly — evidence of human participation in publishing",
    description:
      "Portable, explainable evidence of human participation. Installed with one script, attached to any publication.",
    type: "website",
  },
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=IBM+Plex+Mono:ital,wght@0,400;0,500;1,400&family=Instrument+Serif:ital@0;1&family=Newsreader:ital,opsz,wght@0,6..72,300;0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,300;1,6..72,400&display=swap"
          rel="stylesheet"
        />
        <meta name="theme-color" content="#f3efe4" />
      </head>
      <body>{children}</body>
    </html>
  );
}
