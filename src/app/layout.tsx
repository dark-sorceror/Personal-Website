import type { Metadata, Viewport } from "next";

import { Libre_Baskerville } from "next/font/google";
import { Analytics } from "@/components/Analytics";
import { DotCanvas } from "@/components/background/DotCanvas";
import site from "@/content/site.json";

import "./globals.css";
import "./theme-transition.css";

const libreBaskerville = Libre_Baskerville({
    subsets: ["latin"],
    weight: ["400", "700"],
    variable: "--font-serif",
});

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: site.themeColor,
};

// Search results show the role and the bio; link previews (Open Graph, X)
// keep just the role, as tuned in docs/site-design.md
const description = `${site.role}. ${site.bio}`;

// Link previews (Discord, X, iMessage, Slack, LinkedIn). The card image
// comes from opengraph-image.png and twitter-image.png beside this file;
// metadataBase turns their paths into the absolute URLs crawlers need.
export const metadata: Metadata = {
    metadataBase: new URL(site.url),
    title: site.name,
    description,
    alternates: { canonical: "/" },
    openGraph: {
        type: "website",
        url: "/",
        siteName: new URL(site.url).hostname,
        title: site.name,
        description: site.role,
        locale: "en_US",
    },
    twitter: {
        card: "summary",
        title: site.name,
        description: site.role,
        creator: "@darksorceror_",
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" data-theme="dark" suppressHydrationWarning>
            <head>
                <script
                    dangerouslySetInnerHTML={{
                        __html: `(function(){var t='dark';try{if(localStorage.getItem('theme')==='light')t='light';}catch(e){}document.documentElement.setAttribute('data-theme',t);})();`,
                    }}
                />
                {/* llms.txt describes every page of the site (llmstxt.org v2) */}
                <link rel="describedby" href="/llms.txt" type="text/plain" />
            </head>
            <body className={`${libreBaskerville.variable} antialiased`}>
                <Analytics />
                <DotCanvas />
                {children}
            </body>
        </html>
    );
}
