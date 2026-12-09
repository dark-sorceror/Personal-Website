"use client";

import { linkClassName } from "./linkStyle";
import { trackLinkClick } from "@/lib/session";

// A link that opens off-site pages in a new tab and logs the click. Styled
// as the site's underlined link unless given a class of its own. Clicks are
// logged under `label`, which is only needed when the text has markup in it.
export function InlineLink({
    href,
    className = linkClassName,
    children,
    label = typeof children === "string" ? children : href,
}: {
    href: string;
    className?: string;
    children: React.ReactNode;
    label?: string;
}) {
    const isExternal = href.startsWith("http");

    return (
        <a
            href={href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            className={className}
            onClick={() => trackLinkClick(label, href)}
        >
            {children}
        </a>
    );
}
