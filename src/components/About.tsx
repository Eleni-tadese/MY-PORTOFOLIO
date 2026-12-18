import { Fragment } from "react";
import { ArrowUpRight, Award, GraduationCap, Sparkles, UserRound, Wrench } from "lucide-react";
import type { Certificate, Education, Profile } from "@/content/types";
import GlowCard from "./ui/GlowCard";
import Reveal from "./ui/Reveal";
import { Section, SectionHeading } from "./ui/Section";

export default function About({
  profile,
  education,
  certificates,
}: {
  profile: Profile;
  education: Education[];
  certificates: Certificate[];
}) {
  const { focus } = profile;
  const credentials = [
    ...education.map((e) => ({ icon: GraduationCap, title: e.degree, by: e.school, url: null })),
    ...certificates.map((c) => ({ icon: Award, title: c.title, by: c.issuer, url: c.url })),
  ];

  return (
    <Section id="about" labelledBy="about-title">
      <SectionHeading
        id="about-title"
        index="02"
        eyebrow="About Me"
        title="Engineer, builder,"
        dim="evaluator"
        icon={UserRound}
      />

      <div className="mt-10 grid gap-4 lg:grid-cols-12">
        {/* Statement */}
        <Reveal className="lg:col-span-7">
          <GlowCard className="flex h-full flex-col justify-center gap-5 sm:p-10">
            <p className="eyebrow flex items-center gap-2 text-subtle">
              <Sparkles size={14} className="text-muted" aria-hidden />
              Profile
            </p>
            <p className="display text-xl leading-snug text-muted sm:text-2xl">
              Software Engineer working across{" "}
              {focus.map((f, i) => (
                <Fragment key={f}>
                  <em className="text-fg">{f}</em>
                  {i < focus.length - 2 ? ", " : i === focus.length - 2 ? ", and " : "."}
                </Fragment>
              ))}
            </p>
          </GlowCard>
        </Reveal>

        {/* Services */}
        <Reveal delay={100} className="lg:col-span-5">
          <div className="flex h-full flex-col border border-border bg-surface">
            <p className="eyebrow flex items-center gap-2 p-6 pb-2 text-subtle sm:px-8 sm:pt-8">
              <Wrench size={14} className="text-muted" aria-hidden />
              What I can help with
            </p>
            <ul className="flex flex-1 flex-col justify-center">
              {profile.services.map((s, i) => (
                <li
                  key={s}
                  className="flex items-baseline gap-4 border-b border-border px-6 py-4 last:border-0 sm:px-8"
                >
                  <span className="text-xs tabular-nums text-lime">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="display text-lg sm:text-xl">{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        {/* Credentials strip */}
        <Reveal className="lg:col-span-12">
          <ul className="grid divide-y divide-border border border-border bg-surface md:grid-cols-3 md:divide-x md:divide-y-0">
            {credentials.map(({ icon: Icon, title, by, url }) => (
              <li key={title} className="flex items-start gap-4 p-6">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-border text-muted">
                  <Icon size={18} strokeWidth={1.5} aria-hidden />
                </span>
                <span>
                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-start gap-1 font-semibold transition-colors hover:text-lime"
                    >
                      {title}
                      <ArrowUpRight size={15} aria-hidden className="mt-1 shrink-0 text-subtle group-hover:text-lime" />
                    </a>
                  ) : (
                    <span className="block font-semibold">{title}</span>
                  )}
                  <span className="mt-0.5 block text-sm text-subtle">{by}</span>
                </span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </Section>
  );
}
