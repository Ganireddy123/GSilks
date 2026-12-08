import { createSlice } from "@reduxjs/toolkit";

export const GUEST_WISHLIST_KEY = "gsilks-guest-wishlist";

export function getWishlistProductId(item) {
  const id = item?.product_id ?? item?.id ?? item?.productId;
  return id === undefined || id === null || id === "" ? "" : String(id);
}

export function normalizeWishlistItem(item) {
  const id = item?.product_id ?? item?.id ?? item?.productId;
  if (id === undefined || id === null || id === "") return null;
  return {
    ...item,
    id,
    product_id: id,
    name: item.name || item.product_name || "GSILKS saree",
    slug: item.slug || item.product_slug || "",
    image_url: item.image_url || item.image || "",
  };
}

export function uniqueWishlistItems(items) {
  const unique = new Map();
  (Array.isArray(items) ? items : []).forEach((item) => {
    const normalized = normalizeWishlistItem(item);
    if (normalized) unique.set(getWishlistProductId(normalized), normalized);
  });
  return [...unique.values()];
}

export function readGuestWishlist() {
  try {
    const saved = window.localStorage.getItem(GUEST_WISHLIST_KEY);
    return uniqueWishlistItems(saved ? JSON.parse(saved) : []);
  } catch {
    return [];
  }
}

export function writeGuestWishlist(items) {
  window.localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(uniqueWishlistItems(items)));
}

export function clearGuestWishlist() {
  window.localStorage.removeItem(GUEST_WISHLIST_KEY);
}

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState: {
    items: readGuestWishlist(),
    initialized: false,
    syncing: false,
    pendingIds: [],
    error: "",
  },
  reducers: {
    setWishlistItems(state, action) {
      state.items = uniqueWishlistItems(action.payload);
      state.initialized = true;
      state.syncing = false;
      state.error = "";
    },
    addWishlistItem(state, action) {
      const item = normalizeWishlistItem(action.payload);
      if (!item) return;
      const id = getWishlistProductId(item);
      const index = state.items.findIndex((saved) => getWishlistProductId(saved) === id);
      if (index < 0) state.items.push(item);
      else state.items[index] = item;
    },
    removeWishlistItem(state, action) {
      const id = String(action.payload);
      state.items = state.items.filter((item) => getWishlistProductId(item) !== id);
    },
    setWishlistPending(state, action) {
      const { productId, pending } = action.payload;
      const id = String(productId);
      state.pendingIds = pending
        ? [...new Set([...state.pendingIds, id])]
        : state.pendingIds.filter((pendingId) => pendingId !== id);
    },
    setWishlistSyncing(state, action) {
      state.syncing = Boolean(action.payload);
      state.initialized = true;
    },
    setWishlistError(state, action) {
      state.error = String(action.payload || "");
      state.syncing = false;
      state.initialized = true;
    },
    clearWishlistError(state) {
      state.error = "";
    },
  },
});

export const {
  addWishlistItem,
  clearWishlistError,
  removeWishlistItem,
  setWishlistError,
  setWishlistItems,
  setWishlistPending,
  setWishlistSyncing,
} = wishlistSlice.actions;

export default wishlistSlice.reducer;
