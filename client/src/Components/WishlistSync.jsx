import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import Alert from "@mui/material/Alert";
import Snackbar from "@mui/material/Snackbar";
import AppAPI from "../API";
import {
  clearGuestWishlist,
  clearWishlistError,
  getWishlistProductId,
  readGuestWishlist,
  setWishlistError,
  setWishlistItems,
  setWishlistSyncing,
} from "../State/slices/wishlistSlice";

export default function WishlistSync() {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);
  const { error } = useSelector((state) => state.wishlist);

  useEffect(() => {
    let active = true;
    if (!token) {
      dispatch(setWishlistItems(readGuestWishlist()));
      return () => { active = false; };
    }

    const syncWishlist = async () => {
      dispatch(setWishlistSyncing(true));
      const guestItems = readGuestWishlist();
      let mergeError = "";
      for (const item of guestItems) {
        try {
          await AppAPI.addWishlistItem.post(undefined, { productId: getWishlistProductId(item) });
        } catch (requestError) {
          mergeError = requestError.message;
          break;
        }
      }

      try {
        const result = await AppAPI.getWishlist.get();
        if (!active) return;
        const serverItems = result.data?.items || [];
        dispatch(setWishlistItems(mergeError ? [...serverItems, ...guestItems] : serverItems));
        if (mergeError) {
          dispatch(setWishlistError(`Some saved sarees could not be synced: ${mergeError}`));
          return;
        }
        clearGuestWishlist();
      } catch (requestError) {
        if (!active) return;
        dispatch(setWishlistItems(guestItems));
        dispatch(setWishlistError(requestError.message));
      }
    };

    syncWishlist();
    return () => { active = false; };
  }, [dispatch, token]);

  return (
    <Snackbar
      open={Boolean(error)}
      autoHideDuration={6000}
      onClose={(_, reason) => {
        if (reason !== "clickaway") dispatch(clearWishlistError());
      }}
      anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
    >
      <Alert severity="error" onClose={() => dispatch(clearWishlistError())} sx={{ borderRadius: 0 }}>
        {error}
      </Alert>
    </Snackbar>
  );
}
