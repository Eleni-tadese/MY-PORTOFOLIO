import { ArrowUp } from "lucide-react";
import DiamondBand from "./DiamondBand";

/**
 * The end of the page: a band of rippling diamond dots with the way back to
 * the top set in its middle, and one quiet line beneath it. It repeats no
 * navigation or social links (those are in the header and the Contact section).
 */
export default function Footer({ name, topHref = "#home" }: { name: string; topHref?: string }) {
  const year = new Date().getFullYear();

  // Pulled up into the Contact section's bottom padding so there is no empty gap above the band.
  return (
    <footer className="relative -mt-8 pb-8 md:-mt-12">
      {/* The band fades out toward both edges of the page. */}
      <div className="relative h-24 [mask-image:linear-gradient(90deg,transparent,#000_18%,#000_82%,transparent)]">
        <DiamondBand />
      </div>

      {/* Back to top, sitting in the middle of the band. */}
      <a
        href={topHref}
        aria-label="Back to top"
        className="group absolute left-1/2 top-12 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 rotate-45 place-items-center border border-border-strong bg-bg text-muted transition-colors duration-300 hover:border-lime/70 hover:text-lime"
      >
        <ArrowUp
          size={16}
          strokeWidth={1.5}
          aria-hidden
          className="-rotate-45 transition-transform duration-300 ease-out-quint group-hover:-translate-y-0.5"
        />
      </a>

      <p className="mt-3 px-5 text-center text-sm text-subtle">
        © {year} {name}
      </p>
    </footer>
  );
}
