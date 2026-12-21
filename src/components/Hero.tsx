import { ArrowDownRight } from "lucide-react";
import Button from "./ui/Button";
import RoleRotator from "./motion/RoleRotator";
import Words from "./ui/Words";
import type { Profile } from "@/content/types";

const delay = (ms: number) => ({ "--rise-delay": `${ms}ms` }) as React.CSSProperties;

/**
 * Opening statement: who, what, and where to go next. Text only — the portrait
 * is in the header and the About card, and the project wall follows directly,
 * so the hero stays short enough for the first projects to show beneath it.
 */
export default function Hero({ profile }: { profile: Profile }) {
  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="relative flex min-h-[72svh] flex-col justify-center px-5 pb-10 pt-36 sm:px-8 md:pt-44"
    >
      <div className="relative mx-auto w-full max-w-6xl">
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
          <div className="rise mt-10 flex flex-wrap gap-3" style={delay(520)}>
            <Button href="#work">
              View My Work <ArrowDownRight size={16} aria-hidden />
            </Button>
            {profile.cv && (
              <Button href={profile.cv} variant="ghost">
                View CV
              </Button>
            )}
            <Button href="#contact" variant="ghost">
              Contact Me
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
