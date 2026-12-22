import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import About from "@/components/About";
import Projects from "@/components/Projects";
import Experience from "@/components/Experience";
import Skills from "@/components/Skills";
import Contact from "@/components/Contact";
import Effects from "@/components/Effects";
import Footer from "@/components/Footer";
import { getSiteContent } from "@/lib/content";
import { siteUrl } from "@/lib/site-url";
import Track from "@/components/Track";

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getSiteContent();
  return {
    title: `${profile.name} — ${profile.roles[1] ?? profile.roles[0] ?? "Portfolio"}`,
    description: profile.intro,
    alternates: { canonical: "/" },
    openGraph: { title: profile.name, description: profile.intro, url: "/", siteName: profile.name },
  };
}

export default async function Home() {
  const c = await getSiteContent();
  const featured = c.projects.filter((p) => p.featured);

  // Tells search engines who this site is about and which profiles are hers.
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: c.profile.name,
    jobTitle: c.profile.roles[0],
    url: siteUrl(),
    sameAs: [c.socials.github, c.socials.linkedin, c.socials.leetcode, c.socials.codeforces, c.socials.upwork].filter(Boolean),
  };

  return (
    <div className="relative">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }} />
      <Track />
      {/* Dot field behind the top of the page; it fades out further down. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[1400px]">
        <div className="texture-dots absolute inset-0" />
        <div className="texture-marks absolute inset-0" />
      </div>
      <Effects />
      <Navbar brand={c.profile.name.split(" ")[0]} photo={c.profile.photo} />
      <main id="main" className="relative">
        <Hero profile={c.profile} />
        <Projects projects={featured} github={c.socials.github} />
        <Marquee groups={c.skillGroups} />
        <About profile={c.profile} education={c.education} certificates={c.certificates} />
        <Experience items={c.experience} />
        <Skills
          a2sv={c.profile.a2sv}
          socials={c.socials}
          skillGroups={c.skillGroups}
          projects={c.projects}
        />
        <Contact socials={c.socials} />
      </main>
      <Footer name={c.profile.name} />
    </div>
  );
}
