import { ArrowUpRight, LayoutGrid } from "lucide-react";
import type { Project } from "@/content/types";
import Reveal from "./ui/Reveal";
import { Section, SectionHeading } from "./ui/Section";
import ProjectWall from "./projects/ProjectWall";
import { GithubIcon } from "./icons";

export default function Projects({ projects, github }: { projects: Project[]; github: string }) {
  return (
    <Section id="work" labelledBy="work-title">
      <SectionHeading
        id="work-title"
        index="01"
        eyebrow="Selected Work"
        title="Things I’ve"
        dim="built"
        icon={LayoutGrid}
        intro="Open a project for the details."
      />

      <div className="mt-10">
        <ProjectWall projects={projects} />
      </div>

      <Reveal className="mt-14">
        <a
          href={`${github}?tab=repositories`}
          target="_blank"
          rel="noreferrer"
          className="group flex items-center justify-between gap-4 border-t border-border pt-6 text-muted transition-colors hover:text-lime"
        >
          <span className="flex items-center gap-3">
            <GithubIcon size={18} />
            Practice projects &amp; experiments on GitHub
          </span>
          <ArrowUpRight
            size={18}
            aria-hidden
            className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
          <span className="sr-only">(opens in new tab)</span>
        </a>
      </Reveal>
    </Section>
  );
}
