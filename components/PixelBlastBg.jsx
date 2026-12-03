"use client";

import { useSyncExternalStore } from "react";
import dynamic from "next/dynamic";

// three.js + postprocessing are large; load them only in the browser, after
// the page has rendered, instead of in the initial bundle.
const PixelBlast = dynamic(() => import("./PixelBlast"), { ssr: false });

function subscribeReducedMotion(callback) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function PixelBlastBg() {
  // Server render: assume reduced motion (render nothing) and decide on the client.
  const reduceMotion = useSyncExternalStore(
    subscribeReducedMotion,
    prefersReducedMotion,
    () => true
  );

  if (reduceMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-20 w-full h-screen pointer-events-none"
    >
      <PixelBlast
        variant="circle"
        pixelSize={6}
        color="#B19EEF"
        patternScale={3}
        patternDensity={1.2}
        pixelSizeJitter={0.5}
        enableRipples
        rippleSpeed={0.4}
        rippleThickness={0.12}
        rippleIntensityScale={1.5}
        liquid
        liquidStrength={0.12}
        liquidRadius={1.2}
        liquidWobbleSpeed={5}
        speed={0.6}
        edgeFade={0.25}
        antialias={false}
        transparent
      />
    </div>
  );
}
