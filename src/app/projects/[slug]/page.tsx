import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ExternalLink } from "lucide-react";
import { getSiteContent } from "@/lib/content";
import Navbar from "@/components/Navbar";
import Effects from "@/components/Effects";
import Track from "@/components/Track";
import Footer from "@/components/Footer";
import { GithubIcon } from "@/components/icons";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Reveal from "@/components/ui/Reveal";
import Words from "@/components/ui/Words";
import ProjectVisual from "@/components/projects/ProjectVisual";

type Params = { slug: string };

// Pre-render existing case studies; new ones are rendered on first visit and cached.
export async function generateStaticParams(): Promise<Params[]> {
  const { projects } = await getSiteContent();
  return projects.filter((p) => p.caseStudy).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { projects, profile } = await getSiteContent();
  const project = projects.find((p) => p.slug === slug);
  if (!project) return {};
  return {
    title: `${project.title} case study — ${profile.name}`,
    description: project.summary,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      type: "article",
      title: project.title,
      description: project.subtitle || project.summary,
      url: `/projects/${project.slug}`,
      siteName: profile.name,
    },
  };
}

/** One numbered row of the story: small label on the left, content on the right. */
function Block({
  index,
  title,
  children,
}: {
  index: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Reveal as="section" className="grid gap-4 border-t border-border py-10 md:grid-cols-12 md:gap-10">
      <h2 className="eyebrow flex items-center gap-3 self-start text-muted md:col-span-4">
        <span className="tabular-nums text-lime">{index}</span>
        <span aria-hidden className="h-px w-8 bg-border-strong" />
        {title}
      </h2>
      <div className="text-base leading-relaxed text-muted md:col-span-8">{children}</div>
    </Reveal>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-4">
      {items.map((h) => (
        <li key={h} className="flex gap-4">
          <span aria-hidden className="mt-3.5 h-px w-4 shrink-0 bg-lime" />
          {h}
        </li>
      ))}
    </ul>
  );
}

const delay = (ms: number) => ({ "--rise-delay": `${ms}ms` }) as React.CSSProperties;

export default async function CaseStudyPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const { projects, profile } = await getSiteContent();
  const project = projects.find((p) => p.slug === slug);
  if (!project?.caseStudy) notFound();

  const { caseStudy } = project;
  const screens = project.images.slice(1);
  const sections = [
    { title: "The problem", body: <p className="text-fg">{caseStudy.problem}</p> },
    { title: "The approach", body: <p>{caseStudy.approach}</p> },
    ...(project.role ? [{ title: "My role", body: <p className="text-fg">{project.role}</p> }] : []),
    { title: "What I built", body: <Bullets items={project.highlights} /> },
    ...(caseStudy.improve?.length
      ? [{ title: "What I’d improve", body: <Bullets items={caseStudy.improve} /> }]
      : []),
    {
      title: "Stack",
      body: (
        <ul className="flex flex-wrap gap-2">
          {project.stack.map((s) => (
            <li key={s}>
              <Chip>{s}</Chip>
            </li>
          ))}
        </ul>
      ),
    },
  ];

  return (
    <div className="relative">
      {/* Same dot field and header as the homepage. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[1400px]">
        <div className="texture-dots absolute inset-0" />
        <div className="texture-marks absolute inset-0" />
      </div>
      <Effects />
      <Track />
      <Navbar brand={profile.name.split(" ")[0]} photo={profile.photo} base="/" current="work" />

      <main id="main" className="relative px-5 pb-20 pt-32 sm:px-8 md:pt-40">
        <div className="mx-auto max-w-6xl">
          {/* Header */}
          <header className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <Link
                href="/#work"
                className="eyebrow rise inline-flex items-center gap-2 text-muted transition-colors hover:text-lime"
                style={delay(0)}
              >
                <ArrowLeft size={14} aria-hidden /> All work
              </Link>
              <p className="eyebrow rise mt-8 flex items-center gap-3 text-lime" style={delay(60)}>
                <span aria-hidden className="h-2 w-2 bg-lime" />
                {project.tag}
              </p>
              <h1 className="display mt-5 text-[clamp(2.25rem,6vw,4.5rem)]">
                <Words text={project.title} from={120} step={60} />
              </h1>
              <p className="display rise mt-3 text-xl text-muted sm:text-2xl" style={delay(240)}>
                {project.subtitle}
              </p>
              <p className="mt-8 max-w-2xl text-base font-medium leading-relaxed text-muted">
                <Words text={project.summary} from={320} step={18} />
              </p>
            </div>

            <div className="rise flex flex-col gap-6 lg:col-span-4" style={delay(420)}>
              {project.metrics && project.metrics.length > 0 && (
                <ul aria-label="Key outcomes" className="grid grid-cols-1 border border-border bg-surface">
                  {project.metrics.map((m) => (
                    <li key={m} className="display border-b border-border px-5 py-3.5 text-lg last:border-0">
                      {m}
                    </li>
                  ))}
                </ul>
              )}
              {(project.live || project.code) && (
                <div className="flex flex-wrap gap-3">
                  {project.live && (
                    <Button href={project.live}>
                      <ExternalLink size={15} aria-hidden /> Live demo
                      <span className="sr-only">(opens in new tab)</span>
                    </Button>
                  )}
                  {project.code && (
                    <Button href={project.code} variant="ghost">
                      <GithubIcon size={15} /> Code
                      <span className="sr-only">(opens in new tab)</span>
                    </Button>
                  )}
                </div>
              )}
            </div>
          </header>

          {/* Cover */}
          <Reveal className="frame mt-14 bg-surface p-3 sm:p-5">
            <div className="aspect-[16/10]">
              <ProjectVisual project={project} sizes="(min-width: 1152px) 1120px, 95vw" priority />
            </div>
          </Reveal>

          {/* Story */}
          <div className="mt-16 border-b border-border">
            {sections.map((s, i) => (
              <Block key={s.title} index={String(i + 1).padStart(2, "0")} title={s.title}>
                {s.body}
              </Block>
            ))}
          </div>

          {/* Screens */}
          {screens.length > 0 && (
            <section aria-labelledby="screens-title" className="pt-14">
              <h2 id="screens-title" className="display text-3xl sm:text-4xl">
                More <span className="text-muted">screens</span>
              </h2>
              <div className="mt-8 grid gap-x-6 gap-y-10 md:grid-cols-2">
                {screens.map((shot, i) => (
                  <Reveal as="figure" key={shot.src} delay={(i % 2) * 90}>
                    <div className="frame bg-surface p-3 sm:p-4">
                      <div className="aspect-[16/10]">
                        <ProjectVisual project={project} shot={shot} sizes="(min-width: 768px) 560px, 95vw" />
                      </div>
                    </div>
                    <figcaption className="mt-4 text-base text-muted">{shot.alt}</figcaption>
                  </Reveal>
                ))}
              </div>
            </section>
          )}

          {/* Next steps */}
          <Reveal className="relative isolate mt-20 flex flex-col items-start justify-between gap-6 overflow-hidden border border-border bg-surface p-8 sm:flex-row sm:items-center sm:p-10">
            <div
              aria-hidden
              className="texture-poster absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_left,#000,transparent_70%)]"
            />
            <p className="display text-2xl sm:text-3xl">
              Want to see <span className="text-muted">more of my work?</span>
            </p>
            <div className="flex flex-wrap gap-3">
              <Button href="/#work">
                All projects <ArrowUpRight size={16} aria-hidden />
              </Button>
              <Button href="/#contact" variant="ghost">
                Contact Me
              </Button>
            </div>
          </Reveal>
        </div>
      </main>
      <Footer name={profile.name} topHref="#main" />
    </div>
  );
}
