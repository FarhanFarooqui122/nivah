import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NivahError } from "./Error";

describe("NivahError", () => {
  it("renders an alert with a retry action", () => {
    const html = renderToStaticMarkup(
      <NivahError message="Something went wrong" onRetry={() => {}} />
    );

    expect(html).toContain('role="alert"');
    expect(html).toContain("Something went wrong");
    expect(html).toContain("Try again");
  });

  it("omits the retry action when no handler is provided", () => {
    const html = renderToStaticMarkup(<NivahError message="No retry available" />);

    expect(html).not.toContain("Try again");
  });
});
