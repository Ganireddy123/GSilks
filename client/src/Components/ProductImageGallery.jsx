import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import ImageNotSupportedOutlinedIcon from "@mui/icons-material/ImageNotSupportedOutlined";
import NavigateBeforeIcon from "@mui/icons-material/NavigateBefore";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import { getProductImages, optimizeProductImage } from "../utils/productImages";

function ImageContent({ src, alt, objectFit = "cover", loading = "lazy", sx }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (!src || failed) {
    return (
      <Box
        role="img"
        aria-label={`${alt || "Product"} image unavailable`}
        sx={{
          width: "100%",
          height: "100%",
          display: "grid",
          placeItems: "center",
          bgcolor: "#F1EAE0",
          color: "var(--color-muted, #6E625C)",
          ...sx,
        }}
      >
        <ImageNotSupportedOutlinedIcon aria-hidden="true" sx={{ fontSize: 32, opacity: 0.6 }} />
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={src}
      alt={alt}
      loading={loading}
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      sx={{
        display: "block",
        width: "100%",
        height: "100%",
        objectFit,
        opacity: loaded ? 1 : 0,
        transition: "opacity 180ms ease",
        bgcolor: "#F1EAE0",
        ...sx,
      }}
    />
  );
}

function GalleryContent({
  product,
  thumbnails = false,
  aspectRatio = "3 / 4",
  objectFit = "cover",
  loading = "lazy",
  enableViewer = true,
}) {
  const images = getProductImages(product);
  const name = product?.name || product?.product_name || "GSILKS saree";
  const [activeIndex, setActiveIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const touchStartX = useRef(null);
  const safeIndex = Math.min(activeIndex, Math.max(images.length - 1, 0));
  const activeImage = images[safeIndex] || "";
  const viewerEnabled = enableViewer && Boolean(activeImage);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "ArrowRight" && images.length > 1) {
        event.preventDefault();
        setActiveIndex((index) => (index + 1) % images.length);
      } else if (event.key === "ArrowLeft" && images.length > 1) {
        event.preventDefault();
        setActiveIndex((index) => (index - 1 + images.length) % images.length);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [images.length, open]);

  const openViewer = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (activeImage) setOpen(true);
  };
  const showPrevious = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setActiveIndex((index) => (index - 1 + images.length) % images.length);
  };
  const showNext = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setActiveIndex((index) => (index + 1) % images.length);
  };
  const onTouchStart = (event) => {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  };
  const onTouchEnd = (event) => {
    const startX = touchStartX.current;
    const endX = event.changedTouches[0]?.clientX;
    touchStartX.current = null;
    if (startX === null || endX === undefined || images.length < 2) return;
    const distance = endX - startX;
    if (Math.abs(distance) < 48) return;
    setActiveIndex((index) => (index + (distance < 0 ? 1 : -1) + images.length) % images.length);
  };

  return (
    <>
      <Box sx={{ width: "100%", minWidth: 0 }}>
        <Box
          component={viewerEnabled ? "button" : "div"}
          type={viewerEnabled ? "button" : undefined}
          aria-label={viewerEnabled ? `Open ${name} image viewer` : `${name} image`}
          onClick={viewerEnabled ? openViewer : undefined}
          sx={{
            display: "block",
            width: "100%",
            aspectRatio,
            p: 0,
            overflow: "hidden",
            border: 0,
            bgcolor: "#F1EAE0",
            cursor: viewerEnabled ? "zoom-in" : "default",
            textAlign: "left",
          }}
        >
          <ImageContent
            key={activeImage}
            src={optimizeProductImage(activeImage, 720)}
            alt={name}
            objectFit={objectFit}
            loading={loading}
          />
        </Box>
        {thumbnails && images.length > 1 && (
          <Box role="group" aria-label={`${name} image thumbnails`} sx={{ display: "flex", gap: 1, mt: 1.25, overflowX: "auto", pb: 0.5 }}>
            {images.map((image, index) => (
              <Box
                key={`${image}-${index}`}
                component="button"
                type="button"
                aria-label={`Show image ${index + 1} of ${images.length}`}
                aria-pressed={safeIndex === index}
                onClick={() => setActiveIndex(index)}
                sx={{
                  width: { xs: 64, sm: 76 },
                  height: { xs: 82, sm: 98 },
                  flex: "0 0 auto",
                  p: 0,
                  overflow: "hidden",
                  border: `1px solid ${safeIndex === index ? "var(--color-maroon, #7A1F2B)" : "var(--color-border, #E6DDD0)"}`,
                  bgcolor: "#F1EAE0",
                  cursor: "pointer",
                }}
              >
                <ImageContent src={optimizeProductImage(image, 180)} alt={`${name}, image ${index + 1}`} />
              </Box>
            ))}
          </Box>
        )}
      </Box>
      {enableViewer && (
        <Dialog
          open={open}
          onClose={() => setOpen(false)}
          fullScreen
          aria-label={`${name} image viewer`}
          slotProps={{
            backdrop: { sx: { bgcolor: "rgba(12, 8, 9, 0.92)", backdropFilter: "blur(4px)" } },
            paper: { sx: { bgcolor: "transparent", boxShadow: "none", overflow: "hidden" } },
          }}
        >
          <Box
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            sx={{ position: "relative", display: "grid", width: "100%", height: "100dvh", placeItems: "center", px: { xs: 1, sm: 8 }, py: { xs: 7, sm: 5 } }}
          >
            <IconButton
              aria-label="Close image viewer"
              onClick={() => setOpen(false)}
              sx={{ position: "absolute", top: { xs: 10, sm: 22 }, right: { xs: 10, sm: 26 }, zIndex: 2, color: "#fff", bgcolor: "rgba(255,255,255,.12)", "&:hover": { bgcolor: "rgba(255,255,255,.22)" } }}
            >
              <CloseIcon />
            </IconButton>
            <Box sx={{ width: "100%", height: "100%", display: "grid", placeItems: "center" }}>
              <ImageContent
                key={activeImage}
                src={activeImage}
                alt={`${name}, image ${safeIndex + 1}`}
                objectFit="contain"
                loading="eager"
                sx={{ maxWidth: "100%", maxHeight: "100%", bgcolor: "transparent" }}
              />
            </Box>
            {images.length > 1 && (
              <>
                <IconButton
                  aria-label="Previous image"
                  onClick={showPrevious}
                  sx={{ position: "absolute", left: { xs: 8, sm: 28 }, top: "50%", color: "#fff", bgcolor: "rgba(255,255,255,.12)", "&:hover": { bgcolor: "rgba(255,255,255,.22)" } }}
                >
                  <NavigateBeforeIcon />
                </IconButton>
                <IconButton
                  aria-label="Next image"
                  onClick={showNext}
                  sx={{ position: "absolute", right: { xs: 8, sm: 28 }, top: "50%", color: "#fff", bgcolor: "rgba(255,255,255,.12)", "&:hover": { bgcolor: "rgba(255,255,255,.22)" } }}
                >
                  <NavigateNextIcon />
                </IconButton>
                <Typography sx={{ position: "absolute", bottom: { xs: 18, sm: 24 }, left: 0, right: 0, color: "#fff", textAlign: "center", fontSize: 13, letterSpacing: "0.12em" }}>
                  {safeIndex + 1} / {images.length}
                </Typography>
              </>
            )}
          </Box>
        </Dialog>
      )}
    </>
  );
}

export default function ProductImageGallery(props) {
  const productKey = props.product?.product_id
    ?? props.product?.id
    ?? props.product?.product_slug
    ?? props.product?.slug
    ?? "no-product";
  return <GalleryContent key={productKey} {...props} />;
}
