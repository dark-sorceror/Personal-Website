import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LumenDemo } from "./LumenDemo";

describe("LumenDemo", () => {
    it("keeps the animation's text out of the HTML, where it reads as noise", () => {
        const html = renderToStaticMarkup(
            <LumenDemo onOpenGallery={() => {}} />,
        );
        const text = html.replace(/<[^>]+>/g, "");

        // The written description says it all
        expect(text).toContain("Claude Code had 41 items in its context");
        // The counters and the tiles' labels
        expect(text).not.toContain("22,3100");
        expect(text).not.toContain("Its replies and 12 results");
        // The typed message, once in the description
        expect(text.split("why does the retry test time out?")).toHaveLength(2);
    });
});
