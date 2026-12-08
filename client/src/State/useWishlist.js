import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import AppAPI from "../API";
import {
  addWishlistItem,
  getWishlistProductId,
  removeWishlistItem,
  setWishlistPending,
  writeGuestWishlist,
} from "./slices/wishlistSlice";

export default function useWishlist() {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);
  const items = useSelector((state) => state.wishlist.items);
  const pendingIds = useSelector((state) => state.wishlist.pendingIds);
  const syncing = useSelector((state) => state.wishlist.syncing);

  const changeWishlist = useCallback(async (product, forceRemove = false) => {
    const productId = getWishlistProductId(product);
    if (!productId) throw new Error("This product cannot be added to your wishlist.");
    if (pendingIds.includes(productId)) return null;

    const existing = items.some((item) => getWishlistProductId(item) === productId);
    const shouldSave = !forceRemove && !existing;
    const previousItems = items;
    const nextItems = shouldSave
      ? [...items, product]
      : items.filter((item) => getWishlistProductId(item) !== productId);

    dispatch(setWishlistPending({ productId, pending: true }));
    dispatch(shouldSave ? addWishlistItem(product) : removeWishlistItem(productId));
    try {
      if (!token) {
        writeGuestWishlist(nextItems);
      } else {
        if (shouldSave) {
          await AppAPI.addWishlistItem.post(undefined, { productId });
        } else {
          await AppAPI.removeWishlistItem.delete({ productId });
        }
      }
      return shouldSave;
    } catch (error) {
      const previousItem = previousItems.find((item) => getWishlistProductId(item) === productId);
      dispatch(previousItem ? addWishlistItem(previousItem) : removeWishlistItem(productId));
      throw error;
    } finally {
      dispatch(setWishlistPending({ productId, pending: false }));
    }
  }, [dispatch, items, pendingIds, token]);

  const toggleWishlist = useCallback((product) => changeWishlist(product), [changeWishlist]);
  const removeFromWishlist = useCallback(
    (productOrId) => changeWishlist(
      typeof productOrId === "object" ? productOrId : { id: productOrId },
      true,
    ),
    [changeWishlist],
  );

  const isWishlisted = useCallback(
    (productOrId) => {
      const id = getWishlistProductId(productOrId);
      return Boolean(id && items.some((item) => getWishlistProductId(item) === id));
    },
    [items],
  );

  return {
    items,
    count: items.length,
    pendingIds,
    syncing,
    isWishlisted,
    toggleWishlist,
    removeFromWishlist,
  };
}
