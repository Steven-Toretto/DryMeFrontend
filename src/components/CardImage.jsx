import { useState } from "react";

/**
 * A picture across the top of a card, cropped to fit (object-cover). Pictures are chosen in src/config/images.js.
 * If the file is missing it quietly shows a plain blue block instead of a broken-image icon.
 * ratio: any Tailwind aspect class. 4:3 by default.
 */
function CardImage({ src, ratio = "aspect-[4/3]" }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`relative ${ratio} bg-gradient-to-br from-blue-50 to-blue-100`}>
      {src && !failed && (
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
    </div>
  );
}

export default CardImage;