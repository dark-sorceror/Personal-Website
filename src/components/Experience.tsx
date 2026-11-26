import { Fragment } from "react";
import { ExperienceDisclosure } from "./ExperienceDisclosure";

import { InlineLink } from "@/components/InlineLink";
import {
    formatDates,
    type Entry,
    type Role,
} from "@/components/experienceData";
import styles from "./Experience.module.css";

// Small-caps sans for dates and places, matching the section labels
const metaClassName =
    "font-[system-ui] text-xs font-semibold uppercase tracking-[0.08em] text-(--text-muted) tabular-nums";

// On phones the logo shrinks to the text's cap height and sits on the
// baseline, so lines with a logo are no taller than lines without
function Logo({ src, alt }: { src: string; alt: string }) {
    return (
        <img
            src={src}
            alt={alt}
            className="relative -top-[2px] mr-[5px] inline h-[27px] w-[27px] object-contain align-middle phone:top-0 phone:mr-[4px] phone:h-[1.2em] phone:w-[1.2em] phone:align-[-0.22em]"
        />
    );
}

// "Position @ [logo] Company (badge)"
function Headline({ entry }: { entry: Entry }) {
    return (
        <span className={styles.headline}>
            <span className={styles.role}>{entry.roles[0].title}</span>
            <span className={styles.separator}> @ </span>
            <span className={styles.company}>
                <Logo src={entry.logo} alt={entry.company} />
                {entry.href ? (
                    <InlineLink href={entry.href}>{entry.company}</InlineLink>
                ) : (
                    entry.company
                )}
            </span>
            {entry.badge && (
                <span className={styles.badge}>
                    {" "}
                    <span className={styles.badgeParen}>( </span>
                    <Logo src={entry.badge.logo} alt={entry.badge.alt} />
                    {entry.badge.text}
                    <span className={styles.badgeParen}>)</span>
                </span>
            )}
        </span>
    );
}

// A role's dates, and the place when it's worth naming. On desktop this is
// the right-hand column, with the place on a line of its own; phones have no
// room for the column, so it becomes one line under the role instead.
function Meta({ role }: { role: Role }) {
    const dates = formatDates(role);
    // Still fill the column's cell, so any rows after it keep their places
    if (!dates && !role.location) return <span />;

    return (
        <p className={`${metaClassName} whitespace-nowrap leading-[1.6]`}>
            {dates}
            {role.location && (
                <span className="block font-normal phone:inline phone:font-semibold phone:before:content-['_·_']">
                    {role.location}
                </span>
            )}
        </p>
    );
}

// ---- Ledger: résumé rows. Headline and blurb on the left; dates in a
// fixed right-hand column, flush left so every range starts at the same
// edge, on the baseline of each row's first line. Earlier roles at the same
// place hang underneath on a rule, each with its own dates in the same
// column. On phones the grid falls away and the dates sit under each role,
// so the text can use the full width.
function LedgerItem({ entry }: { entry: Entry }) {
    const [current, ...earlier] = entry.roles;

    return (
        <li className="pl-[6px]">
            <div className="grid grid-cols-[minmax(0,1fr)_152px] items-baseline gap-x-[32px] phone:block">
                <div>
                    <p>
                        <Headline entry={entry} />
                        {entry.description && (
                            <span className={styles.description}>
                                <span className={styles.separator}> — </span>
                                {entry.description}
                            </span>
                        )}
                    </p>
                </div>
                <Meta role={current} />
                {earlier.map((role) => (
                    <Fragment key={role.title}>
                        <div className="mt-[6px] border-l border-(--accent-line) pl-[16px] text-base text-(--text-muted)">
                            <p>
                                <span className="italic">prev.</span>{" "}
                                {role.title}
                            </p>
                        </div>
                        <Meta role={role} />
                    </Fragment>
                ))}
            </div>
        </li>
    );
}

// Native disclosure keeps the phone overview short while preserving every
// description and earlier role for touch and keyboard users.
function MobileLedgerItem({ entry }: { entry: Entry }) {
    const [current, ...earlier] = entry.roles;
    const expandable = Boolean(entry.description || earlier.length);
    const dates = formatDates(current);
    const description = entry.description
        ? entry.description[0].toUpperCase() + entry.description.slice(1)
        : undefined;
    const companyLabel = entry.badge
        ? `${entry.company} (${entry.badge.text})`
        : entry.company;
    const lastSpace = companyLabel.lastIndexOf(" ");
    const linkPrefix = entry.badge
        ? `${entry.company} `
        : companyLabel.slice(0, lastSpace + 1);
    const linkEnding = entry.badge
        ? `(${entry.badge.text})`
        : companyLabel.slice(lastSpace + 1);

    return (
        <li className={styles.mobileEntry}>
            <div className={styles.mobileSummary}>
                <img
                    className={styles.mobileLogo}
                    src={entry.logo}
                    alt=""
                    width={26}
                    height={26}
                />
                <div className={styles.mobilePosition}>
                    <span className={styles.mobileCompany}>
                        {entry.href ? (
                            <InlineLink href={entry.href}>
                                {linkPrefix}
                                <span className={styles.linkEnding}>
                                    {linkEnding}
                                    <span
                                        className={styles.external}
                                        aria-hidden="true"
                                    >
                                        ↗
                                    </span>
                                </span>
                            </InlineLink>
                        ) : (
                            companyLabel
                        )}
                    </span>
                    <span className={styles.mobileRole}>{current.title}</span>
                    <span className={styles.mobileMeta}>
                        {dates && <span>{dates}</span>}
                        {current.location && (
                            <span
                                className={
                                    dates ? styles.mobilePlace : undefined
                                }
                            >
                                {current.location}
                            </span>
                        )}
                    </span>
                </div>
            </div>
            {expandable && (
                <ExperienceDisclosure label={"Details for " + entry.company}>
                    {description && <p>{description}</p>}
                    {earlier.length > 0 && (
                        <div className={styles.mobileHistory}>
                            <p className={styles.historyLabel}>Earlier roles</p>
                            <ol className={styles.historyList}>
                                {earlier.map((role) => (
                                    <li key={role.title}>
                                        <p className={styles.historyTitle}>
                                            {role.title}
                                        </p>
                                        <p className={styles.historyDate}>
                                            {formatDates(role)}
                                            {role.location &&
                                                " · " + role.location}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    )}
                </ExperienceDisclosure>
            )}
        </li>
    );
}

// The desktop ledger keeps the original alignment and bullets.
const listClassName =
    "list-disc pl-[18px] ml-[16px] flex flex-col gap-[16px] text-lg leading-relaxed phone:ml-0 phone:list-none phone:pl-0";

export function ExperienceList({ entries }: { entries: Entry[] }) {
    return (
        <>
            <ul className={`${listClassName} ${styles.desktopList}`}>
                {entries.map((e) => (
                    <LedgerItem key={e.company} entry={e} />
                ))}
            </ul>
            <ul className={styles.mobileList}>
                {entries.map((e) => (
                    <MobileLedgerItem key={e.company} entry={e} />
                ))}
            </ul>
        </>
    );
}
