import { Fragment } from "react";
import Image from "next/image";
import { ArrowUpRight, Award, GraduationCap, UserRound } from "lucide-react";
import type { Certificate, Education, Profile } from "@/content/types";
import AboutAccordion, { type AccordionItem } from "./AboutAccordion";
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

  // The hero already gives the name, roles and intro, so these panels carry
  // only what is new here: services and credentials.
  const items: AccordionItem[] = [
    ...(profile.services.length
      ? [
          {
            id: "services",
            title: "What I can help with",
            count: profile.services.length,
            content: (
              <ul className="border border-border">
                {profile.services.map((s, i) => (
                  <li key={s} className="flex items-baseline gap-4 border-b border-border px-4 py-3 last:border-0">
                    <span className="text-xs tabular-nums text-lime">{String(i + 1).padStart(2, "0")}</span>
                    <span className="text-base text-fg">{s}</span>
                  </li>
                ))}
              </ul>
            ),
          },
        ]
      : []),
    ...(credentials.length
      ? [
          {
            id: "credentials",
            title: "Education & certificates",
            count: credentials.length,
            content: (
              <ul className="grid gap-px border border-border bg-border">
                {credentials.map(({ icon: Icon, title, by, url }) => (
                  <li key={title} className="flex items-start gap-3 bg-surface px-4 py-3">
                    <Icon size={16} strokeWidth={1.5} className="mt-1 shrink-0 text-lime" aria-hidden />
                    <span className="min-w-0">
                      {url ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="group inline-flex items-start gap-1 text-sm font-semibold transition-colors hover:text-lime"
                        >
                          {title}
                          <ArrowUpRight size={14} aria-hidden className="mt-0.5 shrink-0 text-subtle group-hover:text-lime" />
                        </a>
                      ) : (
                        <span className="block text-sm font-semibold">{title}</span>
                      )}
                      <span className="block text-xs text-subtle">{by}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ),
          },
        ]
      : []),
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

      <div className="mt-10 flex flex-col gap-6 md:flex-row md:items-stretch md:gap-8">
        {/* Portrait card: kept narrow so the photo stays modest */}
        <Reveal className="md:w-[300px] md:shrink-0">
          <div className="frame flex h-full flex-col gap-5 bg-surface p-5">
            {profile.photo && (
              <div className="relative mx-auto aspect-[4/5] w-full max-w-[260px] overflow-hidden bg-surface-2 md:max-w-none">
                <Image
                  src={profile.photo}
                  alt={`Portrait of ${profile.name}`}
                  fill
                  sizes="(min-width: 768px) 260px, 260px"
                  className="object-cover object-[50%_30%]"
                />
              </div>
            )}
            <p className="text-[15px] leading-relaxed text-muted">
              Software Engineer working across{" "}
              {focus.map((f, i) => (
                <Fragment key={f}>
                  <span className="text-fg">{f}</span>
                  {i < focus.length - 2 ? ", " : i === focus.length - 2 ? ", and " : "."}
                </Fragment>
              ))}
            </p>
          </div>
        </Reveal>

        {/* Numbered panels */}
        <Reveal delay={100} className="min-w-0 md:flex-1">
          <AboutAccordion items={items} />
        </Reveal>
      </div>
    </Section>
  );
}
