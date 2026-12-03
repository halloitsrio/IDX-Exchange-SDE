import { useState } from "react";
import { parsePhotos } from "../utils/photos";

export default function PropertyImageCarousel({ photos: raw, alt }) {
  const photos = parsePhotos(raw);
  const [index, setIndex] = useState(0);

  if (photos.length === 0) {
    return <div className="card-img no-photo">No photo</div>;
  }

  function go(e, step) {
    e.stopPropagation();
    setIndex((i) => (i + step + photos.length) % photos.length);
  }

  return (
    <div className="carousel">
      <img src={photos[index]} alt={alt} className="card-img" />
      {photos.length > 1 && (
        <>
          <button type="button" className="arrow left" aria-label="Previous photo" onClick={(e) => go(e, -1)}>‹</button>
          <button type="button" className="arrow right" aria-label="Next photo" onClick={(e) => go(e, 1)}>›</button>
          <span className="counter">{index + 1} / {photos.length}</span>
        </>
      )}
    </div>
  );
}