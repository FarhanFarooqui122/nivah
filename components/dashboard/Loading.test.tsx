import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Loading } from "./Loading";

describe("Loading", () => {
  it("uses a non-rotating progress indicator", () => {
    const html = renderToStaticMarkup(<Loading />);
    const rootClass = html.match(/<div[^>]*class="([^"]*)"/)?.[1] ?? "";

    expect(rootClass).not.toContain("animate-spin");
    expect(html).not.toContain("animate-spin");
    expect(html).not.toContain("rotate");
    expect(html).toContain("animate-pulse");
  });

  it("exposes a polite status message while loading", () => {
    const html = renderToStaticMarkup(<Loading />);

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Loading...");
  });
});
