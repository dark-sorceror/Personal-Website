// The profiles and address linked from the sidebar and the mobile dock.
// The agent files and the JSON-LD read them from here too, so a change here
// reaches every copy.
export type SocialLink = {
    kind: "github" | "x" | "linkedin" | "email";
    label: string;
    href: string;
};

export const SOCIAL_LINKS: SocialLink[] = [
    {
        kind: "github",
        label: "GitHub",
        href: "https://github.com/dark-sorceror",
    },
    { kind: "x", label: "X (Twitter)", href: "https://x.com/darksorceror_" },
    {
        kind: "linkedin",
        label: "LinkedIn",
        href: "https://www.linkedin.com/in/haoyan160/",
    },
    { kind: "email", label: "Email", href: "mailto:haoyan160@gmail.com" },
];
