import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ShoppingAssistant from "./ShoppingAssistant";

const { chatMessagePost, chatTranslatePost } = vi.hoisted(() => ({
  chatMessagePost: vi.fn(),
  chatTranslatePost: vi.fn(),
}));

vi.mock("react-redux", () => ({ useSelector: () => false }));
vi.mock("../../API", () => ({
  default: {
    chatMessage: { post: chatMessagePost },
    chatTranslate: { post: chatTranslatePost },
  },
  resolveAssetUrl: (url) => url || "",
}));

function renderAssistant() {
  return render(
    <MemoryRouter>
      <ShoppingAssistant />
    </MemoryRouter>,
  );
}

async function selectLanguage(label) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Chat language" }));
  fireEvent.click(await screen.findByRole("option", { name: label }));
}

async function sendMessage(text) {
  fireEvent.change(screen.getByRole("textbox", { name: "Message GSILKS AI" }), {
    target: { value: text },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
}

describe("ShoppingAssistant transcript translation", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    chatMessagePost.mockResolvedValue({
      data: {
        reply: "Here are some sarees.",
        products: [{
          id: 21,
          slug: "royal-kanchipuram",
          name: "Royal Kanchipuram Saree",
          price: 18500,
          stock_quantity: 1,
          images: [],
        }],
        appliedFilters: { page: 1, limit: 6, search: "silk" },
      },
    });
  });

  it("translates every language from original text and sends product references in follow-ups", async () => {
    chatTranslatePost.mockImplementation((_params, { language, messages }) => ({
      data: {
        translations: messages.map((message, index) => (
          language === "te"
            ? index === 0 ? "తెలుగు ప్రశ్న" : "తెలుగు సమాధానం"
            : language === "hi"
              ? index === 0 ? "हिंदी प्रश्न" : "हिंदी उत्तर"
              : index === 0 ? "English question" : "English answer"
        )),
      },
    }));
    renderAssistant();
    fireEvent.click(screen.getByRole("button", { name: "Open GSILKS AI shopping assistant" }));
    await sendMessage("Show me sarees");
    await screen.findByText("Here are some sarees.");
    expect(await screen.findByText("Royal Kanchipuram Saree")).toBeInTheDocument();

    await selectLanguage("తెలుగు");
    await waitFor(() => expect(screen.getByText("తెలుగు ప్రశ్న")).toBeInTheDocument());
    expect(screen.getByText("పట్టు చీర")).toBeInTheDocument();
    await selectLanguage("हिन्दी");
    await waitFor(() => expect(screen.getByText("हिंदी प्रश्न")).toBeInTheDocument());
    expect(screen.getByText("रेशम की साड़ी")).toBeInTheDocument();
    await selectLanguage("English");
    await waitFor(() => expect(screen.getByText("English question")).toBeInTheDocument());

    expect(chatTranslatePost).toHaveBeenCalledTimes(3);
    for (const [, request] of chatTranslatePost.mock.calls) {
      expect(request.messages.map(({ text, sourceLanguage }) => [text, sourceLanguage])).toEqual([
        ["Show me sarees", "en"],
        ["Here are some sarees.", "en"],
      ]);
    }
    expect(screen.getByText("Royal Kanchipuram Saree")).toBeInTheDocument();
    expect(screen.getByText("Price: ₹18,500")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View Royal Kanchipuram Saree" })).toHaveAttribute(
      "href",
      "/product/royal-kanchipuram",
    );

    await sendMessage("That one");
    await waitFor(() => expect(chatMessagePost).toHaveBeenCalledTimes(2));
    const [, followup] = chatMessagePost.mock.calls[1];
    expect(followup.history).toEqual([
      { role: "user", text: "Show me sarees" },
      { role: "assistant", text: "Here are some sarees." },
    ]);
    expect(followup.productSummary).toEqual({
      products: [{ id: 21, name: "Royal Kanchipuram Saree" }],
      filters: { page: 1, limit: 6, search: "silk" },
    });
  });

  it("keeps the existing transcript and shows the actual translation error code message", async () => {
    chatMessagePost.mockResolvedValue({
      data: { reply: "The original answer stays here.", products: [] },
    });
    chatTranslatePost.mockRejectedValue(Object.assign(
      new Error("The translation service timed out."),
      { code: "TIMEOUT" },
    ));
    renderAssistant();
    fireEvent.click(screen.getByRole("button", { name: "Open GSILKS AI shopping assistant" }));
    await sendMessage("Show sarees");
    await screen.findByText("The original answer stays here.");

    await selectLanguage("తెలుగు");

    expect(await screen.findByText("The AI service took too long to respond. Please retry.")).toBeInTheDocument();
    expect(screen.getByText("Show sarees")).toBeInTheDocument();
    expect(screen.getByText("The original answer stays here.")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Chat language" })).toHaveTextContent("English");
  });

  it("retries the latest failed message without adding a duplicate user bubble", async () => {
    chatMessagePost
      .mockRejectedValueOnce(Object.assign(new Error("network down"), { code: "NETWORK_ERROR" }))
      .mockResolvedValueOnce({
        data: { reply: "The retry succeeded.", products: [] },
      });
    renderAssistant();
    fireEvent.click(screen.getByRole("button", { name: "Open GSILKS AI shopping assistant" }));
    await sendMessage("Show sarees");
    await screen.findByText("Could not connect to GSILKS. Check your connection and retry.");

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText("The retry succeeded.");

    expect(screen.getAllByText("Show sarees")).toHaveLength(1);
    expect(chatMessagePost).toHaveBeenCalledTimes(2);
    expect(chatMessagePost.mock.calls[1][1].history).toEqual([
      { role: "user", text: "Show sarees" },
    ]);
  });

  it("shows a cold-start note when the backend request takes more than five seconds", async () => {
    vi.useFakeTimers();
    let resolveRequest;
    chatMessagePost.mockReturnValue(new Promise((resolve) => {
      resolveRequest = resolve;
    }));
    renderAssistant();
    fireEvent.click(screen.getByRole("button", { name: "Open GSILKS AI shopping assistant" }));
    await sendMessage("Show sarees");

    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Waking up the server, please wait…")).toBeInTheDocument();

    await act(async () => {
      resolveRequest({ data: { reply: "The server is ready.", products: [] } });
      await Promise.resolve();
    });
    vi.useRealTimers();
    expect(await screen.findByText("The server is ready.")).toBeInTheDocument();
  });
});
