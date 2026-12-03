"use client";

import { SOCIAL_LINKS, type SocialLink } from "@/content/links";
import { trackLinkClick } from "@/lib/session";
import { GithubIcon, GmailIcon, LinkedInIcon, XIcon } from "./icons";

const ICONS: Record<SocialLink["kind"], () => React.JSX.Element> = {
    github: GithubIcon,
    x: XIcon,
    linkedin: LinkedInIcon,
    email: GmailIcon,
};

export function SidebarLinks() {
    return (
        <>
            {SOCIAL_LINKS.map(({ kind, href, label }) => {
                const Icon = ICONS[kind];
                // The label is real text, so text converters and agents read
                // "GitHub" rather than an empty link. rel="me" lets the
                // profiles verify this site as theirs
                return (
                    <a
                        key={label}
                        className="flex text-(--link-color) opacity-85 transition-opacity duration-200 hover:opacity-100 [&_svg]:overflow-visible phone:size-[44px] phone:items-center phone:justify-center phone:rounded-full phone:text-(--text) phone:[&_svg]:h-[18px] phone:[&_svg]:w-auto"
                        href={href}
                        target={href.startsWith("http") ? "_blank" : undefined}
                        rel={
                            href.startsWith("http")
                                ? "me noopener noreferrer"
                                : undefined
                        }
                        onClick={() => trackLinkClick(label, href)}
                    >
                        <Icon />
                        <span className="sr-only">{label}</span>
                    </a>
                );
            })}
        </>
    );
}
