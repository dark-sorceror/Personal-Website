import { Fragment } from "react";
import { ExperienceDisclosure } from "./ExperienceDisclosure";

import { InlineLink } from "@/components/ui/InlineLink";
import { formatDates, type Entry, type Role } from "@/content/experience";
import styles from "./Experience.module.css";

// Each job is in the HTML once, in the order it reads: "Position @ Company —
// description", then its dates. Desktop shows it that way; the CSS module
// rearranges the same elements for phones. A second copy hidden with CSS would
// still be read by scrapers and agents, as a second job.

function Logo({
    src,
    alt,
    className = "",
}: {
    src: string;
    alt: string;
    className?: string;
}) {
    return (
        <img
            src={src}
            alt={alt}
            className={`relative -top-[2px] mr-[5px] inline h-[27px] w-[27px] object-contain align-middle ${className}`}
        />
    );
}

// The company, linked, and its badge: "TraceRoot.AI (YC S25)". On phones an
// arrow follows a link, and keeps the last word with it if the line wraps.
function Company({ entry: { company, href, badge } }: { entry: Entry }) {
    const ending = href ? styles.linkEnding : undefined;
    const lastWord = company.lastIndexOf(" ") + 1;

    return (
        <span className={styles.company}>
            {href ? (
                <InlineLink href={href} label={company}>
                    {badge ? (
                        company
                    ) : (
                        <>
                            {company.slice(0, lastWord)}
                            <span className={ending}>
                                {company.slice(lastWord)}
                            </span>
                        </>
                    )}
                </InlineLink>
            ) : (
                company
            )}
            {badge && (
                <>
                    {" "}
                    <span className={ending}>
                        (
                        <span className={styles.badgeLogo}>
                            <Logo src={badge.logo} alt={badge.alt} />
                        </span>
                        {badge.text})
                    </span>
                </>
            )}
        </span>
    );
}

// A role's dates, and the place when it's worth naming. On desktop this is
// the right-hand column, with the place on a line of its own; phones have no
// room for the column, so it becomes one line under the role instead.
function Meta({ role, className }: { role: Role; className: string }) {
    const dates = formatDates(role);
    // Still fill the column's cell, so any rows after it keep their places
    if (!dates && !role.location) return <span className={className} />;

    return (
        <p className={`${styles.meta} ${className}`}>
            {dates}
            {dates && role.location && " "}
            {role.location && (
                <span className={`${styles.place} ${dates ? styles.dot : ""}`}>
                    {role.location}
                </span>
            )}
        </p>
    );
}

// Résumé rows. Headline and blurb on the left; dates in a fixed right-hand
// column, flush left so every range starts at the same edge, on the baseline
// of each row's first line. Earlier roles at the same place hang underneath
// on a rule, each with its own dates in the same column.
function Item({ entry }: { entry: Entry }) {
    const [current, ...earlier] = entry.roles;

    return (
        <li className={`pl-[6px] ${styles.entry}`}>
            <div
                className={`grid grid-cols-[minmax(0,1fr)_152px] items-baseline gap-x-[32px] ${styles.row}`}
            >
                <div className={styles.headline}>
                    <span className={styles.role}>{current.title}</span>
                    <span className={styles.separator}> @ </span>
                    {/* The name follows as text; an alt would read it twice */}
                    <Logo src={entry.logo} alt="" className={styles.logo} />
                    <Company entry={entry} />
                    {entry.description && (
                        <ExperienceDisclosure
                            label={"Details for " + entry.company}
                        >
                            <span className={styles.separator}> — </span>
                            {entry.description}
                        </ExperienceDisclosure>
                    )}
                </div>
                <Meta role={current} className={styles.currentMeta} />
                {earlier.map((role) => (
                    <Fragment key={role.title}>
                        <div
                            className={`mt-[6px] border-l border-(--accent-line) pl-[16px] text-base text-(--text-muted) ${styles.earlier}`}
                        >
                            <span className={`italic ${styles.separator}`}>
                                prev.
                            </span>{" "}
                            {role.title}
                        </div>
                        <Meta role={role} className={styles.earlierMeta} />
                    </Fragment>
                ))}
            </div>
        </li>
    );
}

export function ExperienceList({ entries }: { entries: Entry[] }) {
    return (
        <ul
            className={`ml-[16px] flex list-disc flex-col gap-[16px] pl-[18px] text-lg leading-relaxed ${styles.list}`}
        >
            {entries.map((e) => (
                <Item key={e.company} entry={e} />
            ))}
        </ul>
    );
}
