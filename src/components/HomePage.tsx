import { ThemeToggle } from "@/components/ThemeToggle";
import { SidebarLinks } from "@/components/SidebarLinks";
import { Bookshelf } from "@/components/Bookshelf";
import { Projects } from "@/components/Projects";
import { Quotes } from "@/components/Quotes";
import { ExperienceList } from "@/components/Experience";
import { CURRENTLY, PREVIOUSLY } from "@/components/experienceData";
import { MobileDock } from "@/components/MobileDock";
import site from "@/lib/site.json";

function SectionLabel({ children }: { children: React.ReactNode }) {
    return (
        <h2 className="section-label mb-[15px] flex items-center gap-[10px] font-[system-ui] text-sm font-semibold uppercase tracking-[0.12em] text-(--text-muted)">
            {children}
        </h2>
    );
}

export function HomePage({
    appearanceClassName = "",
    footerArt,
}: {
    appearanceClassName?: string;
    footerArt?: React.ReactNode;
} = {}) {
    // The gap above the page grows with the window's height, so a short
    // window doesn't spend a quarter of itself on it. It stays between 60px
    // and 150px, the original, which a full-height window on a 1440p
    // screen reaches.
    return (
        <div className="flex min-h-dvh justify-center pt-(--top-gap) [--top-gap:clamp(60px,11.5vh,150px)] phone:pt-0">
            <div
                data-page-shell
                className="relative flex w-full max-w-[1040px] px-[24px] pt-[48px] phone:mt-[15px] phone:px-[30px] phone:pt-0"
            >
                {/* Wide screens centre the content column on its own and hang the
                    link bar in the margin to its left */}
                <div className="shrink-0 phone:hidden min-[960px]:absolute min-[960px]:top-0 min-[960px]:right-[calc(100%-24px)] min-[960px]:bottom-0">
                    <aside
                        aria-label="Social links"
                        className="sidebar sticky top-[calc(var(--top-gap)+48px)] mr-[38px] flex w-[72px] shrink-0 flex-col items-center gap-[31px] self-start pt-[5px] pr-[38px]"
                    >
                        <SidebarLinks />
                    </aside>
                </div>

                <main className="w-full min-w-0 flex-1 font-[family-name:var(--font-serif),Georgia,serif]">
                    <header data-home-header className="mb-[30px]">
                        <div
                            data-home-identity
                            className="flex items-center justify-between"
                        >
                            <div>
                                <h1 className="m-0 text-[36px] leading-[1.1] font-bold text-(--link-color)">
                                    {site.name}
                                </h1>
                                <p className="mobile-location hidden phone:block">
                                    Hamilton, ON
                                </p>
                            </div>
                            <div
                                className={`flex items-center gap-[8px] font-[system-ui] text-sm font-semibold tracking-[0.08em] uppercase text-(--text-muted) phone:hidden ${appearanceClassName}`}
                            >
                                <span>
                                    <ThemeToggle />
                                </span>
                                <span
                                    data-appearance-location
                                    className="mb-px ml-[10px] phone:hidden"
                                >
                                    Hamilton, ON
                                </span>
                            </div>
                        </div>
                        <p
                            data-home-intro
                            className="mt-[20px] max-w-[58ch] text-lg leading-[1.65] text-(--text-muted) [text-wrap:pretty]"
                        >
                            {site.bio}
                        </p>
                    </header>
                    <section className="mb-[28px]">
                        <SectionLabel>Currently</SectionLabel>
                        <ExperienceList entries={CURRENTLY} />
                    </section>
                    <section className="mb-[28px]">
                        <SectionLabel>Previously</SectionLabel>
                        <ExperienceList entries={PREVIOUSLY} />
                    </section>
                    <section className="mb-[28px]">
                        <SectionLabel>Projects</SectionLabel>
                        <Projects />
                    </section>
                    <section className="mb-[60px] phone:mb-[36px]">
                        <SectionLabel>On the shelf</SectionLabel>
                        <Bookshelf />
                    </section>
                    <footer className="flex items-center justify-between gap-[32px] pb-[80px] phone:flex-col phone:items-start phone:gap-[24px]">
                        <p
                            data-last-updated
                            className="m-0 shrink-0 font-[system-ui] text-xs font-semibold tracking-[0.1em] uppercase text-(--text-muted)"
                        >
                            Last updated{" "}
                            {new Date().toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                            })}
                        </p>
                        <Quotes />
                        {footerArt}
                    </footer>
                </main>
            </div>
            <MobileDock />
        </div>
    );
}
