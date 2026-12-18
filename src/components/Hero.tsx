import Image from "next/image";
import { ArrowDownRight } from "lucide-react";
import Button from "./ui/Button";
import RoleRotator from "./motion/RoleRotator";
import type { Profile } from "@/content/types";

const delay = (ms: number) => ({ "--rise-delay": `${ms}ms` }) as React.CSSProperties;

/** Words that rise in one after another on page load (CSS only). */
function Words({ text, from, step, dimAfter }: { text: string; from: number; step: number; dimAfter?: number }) {
  return text.split(" ").map((w, i) => (
    <span key={i}>
      <span
        className={`rise inline-block ${dimAfter !== undefined && i >= dimAfter ? "text-muted" : ""}`}
        style={{ "--rise-delay": `${from + i * step}ms`, "--rise-y": "0.4em" } as React.CSSProperties}
      >
        {w}
      </span>{" "}
    </span>
  ));
}

export default function Hero({ profile }: { profile: Profile }) {
  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="relative flex min-h-[100svh] flex-col justify-center px-5 pb-20 pt-32 sm:px-8"
    >
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="eyebrow rise flex items-center gap-3 text-muted" style={delay(0)}>
            <span aria-hidden className="pulse-dot h-2 w-2 bg-lime" />
            Hello, I&apos;m
          </p>
          <h1 id="hero-title" className="display mt-5 text-[clamp(2.25rem,7vw,4.5rem)]">
            {/* First name white, the rest grey. */}
            <Words text={profile.name} from={80} step={60} dimAfter={1} />
          </h1>
          <p className="display rise mt-3 text-xl text-muted sm:text-2xl" style={delay(220)}>
            <RoleRotator roles={profile.roles} />
          </p>
          <p className="mt-8 max-w-lg text-base font-medium leading-relaxed text-muted">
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

        {profile.photo && (
          <div className="rise lg:col-span-5 lg:justify-self-end" style={delay(200)}>
            <figure className="frame relative mx-auto w-[300px] max-w-full bg-surface p-4 sm:w-[360px] sm:p-5">
              <div className="relative aspect-[4/5] overflow-hidden">
                <Image
                  src={profile.photo}
                  alt={`Portrait of ${profile.name}`}
                  fill
                  priority
                  sizes="(min-width: 1024px) 360px, 90vw"
                  className="object-cover object-[50%_35%]"
                />
              </div>
            </figure>
          </div>
        )}
      </div>
    </section>
  );
}
