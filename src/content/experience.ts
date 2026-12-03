export type Role = {
    title: string;
    start: string; // "Sep 2026"
    end?: string; // omitted while ongoing
    // Always visible with the role's dates, including on mobile.
    location?: string;
};

export type Entry = {
    // Newest first; roles[0] is the headline position
    roles: Role[];
    company: string;
    // Schools and programmes, which the JSON-LD lists as alumniOf rather
    // than worksFor. Omitted for work.
    kind?: "education";
    href?: string;
    logo: string;
    // Small trailing badge, e.g. the YC batch
    badge?: { logo: string; alt: string; text: string };
    description?: string;
};

export const CURRENTLY: Entry[] = [
    {
        roles: [
            {
                title: "Founding Engineer",
                start: "Sep 2026",
                location: "San Francisco, CA",
            },
            {
                title: "Software Engineer Intern",
                start: "May 2026",
                end: "Aug 2026",
            },
        ],
        company: "TraceRoot.AI",
        href: "https://traceroot.ai",
        logo: "/media/logos/traceroot-ai.png",
        badge: {
            logo: "/media/logos/y-combinator.png",
            alt: "Y Combinator",
            text: "YC S25",
        },
        description:
            "building infrastructure that lets AI agents debug and fix themselves",
    },
    {
        roles: [
            {
                title: "Co-Founder",
                start: "Oct 2026",
                location: "Hamilton, ON",
            },
        ],
        company: "ML³ Labs",
        href: "https://ml3labs.com/",
        logo: "/media/logos/ml3-labs.png",
        description: "when late means wrong",
    },
    {
        roles: [
            {
                title: "Embedded Systems & Controls Software Lead",
                start: "Sep 2026",
                location: "Hamilton, ON",
            },
            {
                title: "Embedded Systems Software Engineer",
                start: "Oct 2025",
                end: "Sep 2026",
            },
        ],
        company: "McMaster Exoskeleton",
        href: "https://www.macexo.com",
        logo: "/media/logos/mcmaster-exoskeleton.png",
        description:
            "leading a team of 9 developing sensing and control software for a powered exoskeleton. Work includes 500 Hz IMU acquisition and a distributed CAN network",
    },
    {
        roles: [
            {
                title: "Bachelor of Software Engineering Co-op, B.Eng.",
                start: "Sep 2025",
                end: "Apr 2029",
                location: "Hamilton, ON",
            },
        ],
        company: "McMaster University",
        kind: "education",
        logo: "/media/logos/mcmaster.png",
    },
];

export const PREVIOUSLY: Entry[] = [
    {
        roles: [
            {
                title: "AI/ML Engineer",
                start: "Nov 2025",
                end: "Oct 2026",
                location: "Hamilton, ON",
            },
        ],
        company: "McMaster EcoCAR",
        href: "https://www.macecocar.ca",
        logo: "/media/logos/mcmaster-ecocar.jpg",
        description:
            "developing model-based controls, diagnostics, and perception for autonomous EV systems",
    },
    {
        roles: [
            {
                title: "Autonomous & Robotics Engineer",
                start: "Sep 2022",
                end: "Jun 2025",
                location: "Calgary, AB",
            },
        ],
        company: "VEX Robotics Team 3388N",
        href: "https://github.com/dark-sorceror/Nova_High-Stakes-2024-25",
        logo: "/media/logos/nova-robotics.png",
        description:
            "built autonomous navigation software in C/C++; the team placed 6th of 200 at Canada's largest VEX tournament",
    },
    {
        roles: [
            {
                title: "Robotics Coach",
                start: "Sep 2024",
                end: "May 2025",
                location: "Calgary, AB",
            },
        ],
        company: "Western Mechatronics",
        href: "https://www.westernmech.ca/",
        logo: "/media/logos/western-mechatronics.png",
        description:
            "mentored the next generation of robotics engineers through hands-on design and programming",
    },
    {
        roles: [
            {
                title: "Diploma Programme",
                start: "Sep 2022",
                end: "May 2025",
                location: "Calgary, AB",
            },
        ],
        company: "International Baccalaureate",
        kind: "education",
        logo: "/media/logos/ib.png",
    },
];

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

const parse = (d: string) => {
    const [month, year] = d.split(" ");
    return { month, year, index: Number(year) * 12 + MONTHS.indexOf(month) };
};

// As much detail as the stint needs. Current and short roles keep their
// months ("Sep 2026 – Now", "May – Aug 2026", "Oct 2025 – Sep 2026"),
// where a bare year would hide a summer internship. Finished stints of a
// year or more read as years ("2022 – 2025"). Empty when the start is
// unknown.
export function formatDates({ start, end }: Role) {
    if (!start) return "";
    if (!end) return `${start} – Now`;

    const from = parse(start);
    const to = parse(end);
    if (to.index - from.index >= 12) return `${from.year} – ${to.year}`;
    if (from.year === to.year) return `${from.month} – ${end}`;
    return `${start} – ${end}`;
}
