import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { orderProductImages } = require("../controllers/productController");

describe("orderProductImages", () => {
  it("preserves the administrator's order across saved and uploaded images", async () => {
    const images = orderProductImages(
      ["saved-a", "saved-b"],
      ["uploaded-c"],
      [
        { type: "saved", url: "saved-b" },
        { type: "upload", index: 0 },
        { type: "saved", url: "saved-a" },
      ],
    );

    expect(images).toEqual(["saved-b", "uploaded-c", "saved-a"]);
  });

  it("rejects order references that do not match an uploaded or saved image", async () => {
    expect(() => orderProductImages(
      ["saved-a"],
      ["uploaded-b"],
      [{ type: "upload", index: 3 }],
    )).toThrow("Image ordering contains an invalid image reference.");
  });

  it("keeps the existing image-first behavior for requests without ordering metadata", async () => {
    const images = orderProductImages(["saved-a"], ["uploaded-b"], null);

    expect(images).toEqual(["saved-a", "uploaded-b"]);
  });
});
