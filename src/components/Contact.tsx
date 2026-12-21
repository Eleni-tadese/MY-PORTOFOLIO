import { ArrowUpRight, Mail } from "lucide-react";
import type { Socials } from "@/content/types";
import { GithubIcon, LinkedinIcon } from "./icons";
import Reveal from "./ui/Reveal";
import { Eyebrow, HeadingWords, Section } from "./ui/Section";
import ContactForm from "./ContactForm";
import CopyEmail from "./CopyEmail";

export default function Contact({ socials }: { socials: Socials }) {
  const channels = [
    { label: "LinkedIn", href: socials.linkedin, Icon: LinkedinIcon },
    { label: "GitHub", href: socials.github, Icon: GithubIcon },
    ...(socials.upwork ? [{ label: "Upwork", href: socials.upwork, Icon: ArrowUpRight }] : []),
  ].filter((c) => c.href);

  return (
    <Section id="contact" labelledBy="contact-title">
      <Reveal className="relative isolate overflow-hidden border border-border bg-surface p-6 sm:p-10">
        {/* Same dot field as the top of the page, fading out from the top edge */}
        <div
          aria-hidden
          className="texture-poster absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_top,#000,transparent_65%)]"
        />

        <Eyebrow index="05">Get In Touch</Eyebrow>
        <h2 id="contact-title" className="display group/heading mt-5 text-3xl sm:text-4xl md:text-5xl">
          <HeadingWords title="Let’s" dim="Connect" icon={Mail} />
        </h2>
        <p className="mt-5 max-w-md font-medium text-muted">
          I&apos;m always interested in new opportunities and collaborations.
        </p>

        <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Write to me */}
          <div className="lg:col-span-7">
            <ContactForm />
          </div>

          {/* Or reach me directly */}
          <aside className="lg:col-span-5">
            <p className="eyebrow text-subtle">Or email me</p>
            <div className="mt-3 flex items-center gap-3">
              <a
                href={`mailto:${socials.email}`}
                className="group inline-flex min-w-0 items-center gap-2 text-lg tracking-tight transition-colors hover:text-lime sm:text-xl"
              >
                <span className="truncate">{socials.email}</span>
                <ArrowUpRight
                  aria-hidden
                  className="h-[0.8em] w-[0.8em] shrink-0 text-muted transition-[transform,color] duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-lime"
                />
              </a>
              <CopyEmail email={socials.email} />
            </div>

            <div aria-hidden className="my-8 h-px w-full bg-border" />

            <p className="eyebrow text-subtle">Elsewhere</p>
            <ul className="mt-3 flex flex-wrap gap-3">
              {channels.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-quiet group inline-flex items-center gap-3 py-2 pl-2 pr-5 text-sm font-semibold hover:text-lime"
                  >
                    <span className="flex h-9 w-9 items-center justify-center bg-surface-2 text-muted transition-colors group-hover:text-lime">
                      <Icon size={16} aria-hidden />
                    </span>
                    {label}
                    <span className="sr-only">(opens in new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </Reveal>
    </Section>
  );
}
