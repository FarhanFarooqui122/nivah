import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Loading } from "./Loading";

describe("Loading", () => {
  it("spins only the spinner, not the full-screen wrapper", () => {
    const html = renderToStaticMarkup(<Loading />);
    const rootClass = html.match(/<div[^>]*class="([^"]*)"/)?.[1] ?? "";
    const svgClass = html.match(/<svg[^>]*class="([^"]*)"/)?.[1] ?? "";

    expect(rootClass).not.toContain("animate-spin");
    expect(svgClass).toContain("animate-spin");
    expect(html.match(/animate-spin/g)).toHaveLength(1);
  });

  it("exposes a polite status message while loading", () => {
    const html = renderToStaticMarkup(<Loading />);

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Loading...");
  });
});
