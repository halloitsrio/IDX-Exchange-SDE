import { useEffect, useRef, useState } from "react";
import { parsePhotos } from "../utils/photos";

export default function PropertyImageGallery({ photos: raw, alt }) {
  const photos = parsePhotos(raw);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const lightboxRef = useRef(null);

  // A div only receives key events while it has focus, so focus it when it opens
  useEffect(() => {
    if (open && lightboxRef.current) lightboxRef.current.focus();
  }, [open]);

  if (photos.length === 0) {
    return <div className="gallery-empty">No photos available</div>;
  }

  const step = (d) => setIndex((i) => (i + d + photos.length) % photos.length);

  function handleKeyDown(e) {
    if (e.key === "Escape") setOpen(false);
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
  }

  return (
    <div className="gallery">
      <img src={photos[index]} alt={alt} className="gallery-main" onClick={() => setOpen(true)} />

      <div className="thumbs">
        {photos.map((src, i) => (
          <img
            key={i}
            src={src}
            alt={`${alt} thumbnail ${i + 1}`}
            className={"thumb" + (i === index ? " active" : "")}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>

      {open && (
        <div
          className="lightbox"
          ref={lightboxRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          onKeyDown={handleKeyDown}
          onClick={() => setOpen(false)}
        >
          <button type="button" className="lb-close" aria-label="Close" onClick={() => setOpen(false)}>×</button>
          {photos.length > 1 && (
            <button type="button" className="lb-arrow left" aria-label="Previous photo"
              onClick={(e) => { e.stopPropagation(); step(-1); }}>‹</button>
          )}
          <img src={photos[index]} alt={alt} className="lb-img" onClick={(e) => e.stopPropagation()} />
          {photos.length > 1 && (
            <button type="button" className="lb-arrow right" aria-label="Next photo"
              onClick={(e) => { e.stopPropagation(); step(1); }}>›</button>
          )}
          <span className="lb-counter">{index + 1} / {photos.length}</span>
        </div>
      )}
    </div>
  );
}