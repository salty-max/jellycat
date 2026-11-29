import { render } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { Icon } from "../os/icons/icon";
import { BrandMarkSprite } from "./mark";
import { BRAND_MARK } from "./art";

describe("the shared studio mark", () => {
  test("replaces the cat icon at either slot size and stays decorative", () => {
    for (const scale of [1, 2] as const) {
      const { container, unmount } = render(<Icon name="cat" scale={scale} />);
      const svg = container.querySelector("svg")!;
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).toHaveAttribute("focusable", "false");
      expect(svg).toHaveAttribute("width", String(16 * scale));
      expect(svg).toHaveAttribute("viewBox", BRAND_MARK.viewBox);
      expect(svg.querySelectorAll("use")).toHaveLength(2);
      expect(svg.querySelector("path")).toBeNull();
      unmount();
    }
  });

  test("paints counters over the dither and swaps both inks for the selected menu", () => {
    const { container, rerender } = render(<Icon name="cat" />);
    const paths = () => container.querySelectorAll("use");
    expect(paths()[0]).toHaveAttribute("fill", "var(--phosphor-bg)");
    expect(paths()[1]).toHaveAttribute("fill", "currentColor");
    rerender(<Icon name="cat" inverted />);
    expect(paths()[0]).toHaveAttribute("fill", "currentColor");
    expect(paths()[1]).toHaveAttribute("fill", "var(--phosphor-bg)");
    rerender(<Icon name="folder" />);
    expect(container.querySelector("svg")).toHaveAttribute("viewBox", "0 0 16 16");
    expect(container.querySelector("[data-brand-mark]")).toBeNull();
  });

  test("the two paths are drawn once in the sprite, and every mark points at them", () => {
    const { container } = render(
      <>
        <BrandMarkSprite />
        <Icon name="cat" />
        <Icon name="cat" scale={1} />
      </>,
    );
    const sprite = container.querySelector("svg")!;
    expect(sprite).toHaveAttribute("aria-hidden", "true");
    const [silhouette, foreground] = [...sprite.querySelectorAll("path")];
    expect(silhouette).toHaveAttribute("d", BRAND_MARK.silhouette);
    expect(foreground).toHaveAttribute("d", BRAND_MARK.foreground);
    expect(container.querySelectorAll("[data-brand-mark] path")).toHaveLength(0);
    for (const use of container.querySelectorAll("[data-brand-mark] use")) {
      expect(sprite.querySelector(use.getAttribute("href")!)).not.toBeNull();
    }
  });
});
