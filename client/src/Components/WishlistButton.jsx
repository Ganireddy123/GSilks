import { useState } from "react";
import Alert from "@mui/material/Alert";
import IconButton from "@mui/material/IconButton";
import Snackbar from "@mui/material/Snackbar";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import useWishlist from "../State/useWishlist";

export default function WishlistButton({ product, sx, iconSize = 20 }) {
  const { isWishlisted, pendingIds, syncing, toggleWishlist } = useWishlist();
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const productId = String(product?.product_id ?? product?.id ?? "");
  const saved = isWishlisted(product);
  const pending = syncing || pendingIds.includes(productId);

  const handleClick = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    try {
      const added = await toggleWishlist(product);
      if (added === null) return;
      setNoticeType("success");
      setNotice(added ? "Saved to your wishlist." : "Removed from your wishlist.");
    } catch (error) {
      setNoticeType("error");
      setNotice(error.message || "Your wishlist could not be updated.");
    }
  };

  return (
    <>
      <IconButton
        type="button"
        aria-label={`${saved ? "Remove" : "Add"} ${product?.name || "saree"} ${saved ? "from" : "to"} wishlist`}
        aria-pressed={saved}
        disabled={pending}
        onClick={handleClick}
        sx={[
          {
            color: saved ? "var(--color-maroon, #7A1F2B)" : "var(--color-ink, #2B2620)",
            "&:hover": { color: "var(--color-maroon, #7A1F2B)" },
            "&:focus-visible": { outline: "2px solid var(--color-maroon, #7A1F2B)", outlineOffset: 2 },
          },
          ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
        ]}
      >
        {saved ? <FavoriteIcon sx={{ fontSize: iconSize }} /> : <FavoriteBorderIcon sx={{ fontSize: iconSize }} />}
      </IconButton>
      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={2400}
        onClose={() => setNotice("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity={noticeType} onClose={() => setNotice("")} sx={{ borderRadius: 0 }}>
          {notice}
        </Alert>
      </Snackbar>
    </>
  );
}
