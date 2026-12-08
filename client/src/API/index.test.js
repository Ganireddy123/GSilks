import { beforeEach, describe, expect, it, vi } from "vitest";

const { axiosRequest } = vi.hoisted(() => ({ axiosRequest: vi.fn() }));

vi.mock("axios", () => ({
  default: { request: axiosRequest },
}));

import axios from "axios";
import AppAPI from "./index";

describe("API request errors", () => {
  beforeEach(() => {
    axios.request.mockReset();
  });

  it("uses a 30-second timeout and maps Axios timeouts to TIMEOUT", async () => {
    axios.request.mockRejectedValue(Object.assign(new Error("timeout"), { code: "ECONNABORTED" }));

    await expect(AppAPI.chatMessage.post(undefined, { message: "Show sarees" }))
      .rejects.toMatchObject({
        code: "TIMEOUT",
        message: "The request timed out. Please try again.",
      });
    expect(axios.request).toHaveBeenCalledWith(expect.objectContaining({ timeout: 30000 }));
  });
});
