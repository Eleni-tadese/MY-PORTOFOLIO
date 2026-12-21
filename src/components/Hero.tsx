import { ArrowDownRight, ArrowRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import HeroFigure from "./HeroFigure";
import RoleRotator from "./motion/RoleRotator";
import Words from "./ui/Words";
import type { Profile } from "@/content/types";

const delay = (ms: number) => ({ "--rise-delay": `${ms}ms` }) as React.CSSProperties;

type Action = { label: string; href: string; Icon: LucideIcon; external?: boolean };

/**
 * Opening statement: who and what on the left; on the right, the three ways
 * forward as a numbered list, set over a large rippling diamond of dots.
 * No portrait here — it is in the header and the About card — and the hero
 * stays short enough for the first projects to show beneath it.
 */
export default function Hero({ profile }: { profile: Profile }) {
  const actions: Action[] = [
    { label: "View My Work", href: "#work", Icon: ArrowDownRight },
    ...(profile.cv ? [{ label: "View CV", href: profile.cv, Icon: ArrowUpRight, external: /^https?:/.test(profile.cv) }] : []),
    { label: "Contact Me", href: "#contact", Icon: ArrowRight },
  ];

  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="relative flex min-h-[72svh] flex-col justify-center overflow-x-clip px-5 pb-10 pt-36 sm:px-8 md:pt-44"
    >
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="max-w-3xl">
          <p className="eyebrow rise flex items-center gap-3 text-muted" style={delay(0)}>
            <span aria-hidden className="pulse-dot h-2 w-2 bg-lime" />
            Hello, I&apos;m
          </p>
          <h1 id="hero-title" className="display mt-5 text-[clamp(2.25rem,7vw,4.5rem)]">
            {/* First name in the main tone, the rest grey. */}
            <Words text={profile.name} from={80} step={60} dimAfter={1} />
          </h1>
          <p className="display rise mt-3 text-xl text-muted sm:text-2xl" style={delay(220)}>
            <RoleRotator roles={profile.roles} />
          </p>
          <p className="mt-8 max-w-xl text-base font-medium leading-relaxed text-muted">
            <Words text={profile.intro} from={300} step={22} />
          </p>
        </div>

        {/* `isolate` keeps the figure's negative z-index inside this column, above the page colour. */}
        <div className="relative isolate">
          {/* Background figure: larger than its column, so it spills behind the list. */}
          <div
            aria-hidden
            className="rise pointer-events-none absolute left-1/2 top-1/2 -z-10 hidden -translate-x-1/2 -translate-y-1/2 opacity-80 md:block"
            style={delay(200)}
          >
            <HeroFigure size={640} />
          </div>

          <nav aria-label="Start here" className="rise" style={delay(480)}>
            <ul className="border border-border bg-bg/75 backdrop-blur-sm">
              {actions.map(({ label, href, Icon, external }, i) => (
                <li key={label} className="border-b border-border last:border-b-0">
                  <a
                    href={href}
                    {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
                    className="group relative flex items-center gap-4 px-5 py-5 transition-colors duration-300 hover:bg-surface sm:px-6"
                  >
                    <span
                      aria-hidden
                      className="absolute inset-y-0 left-0 w-px origin-top scale-y-0 bg-lime transition-transform duration-500 ease-out-quint group-hover:scale-y-100 group-focus-visible:scale-y-100"
                    />
                    <span className="text-xs tabular-nums text-lime">{String(i + 1).padStart(2, "0")}</span>
                    <span className="display flex-1 text-xl sm:text-2xl">{label}</span>
                    <Icon
                      size={20}
                      strokeWidth={1.5}
                      aria-hidden
                      className="shrink-0 text-muted transition-[transform,color] duration-300 ease-out-quint group-hover:translate-x-1 group-hover:text-lime"
                    />
                    {external && <span className="sr-only">(opens in new tab)</span>}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </section>
  );
}
