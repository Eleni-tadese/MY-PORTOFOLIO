import type { Metadata, Viewport } from "next";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const display = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const body = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

// Dark is the default. The admin always stays dark.
const themeScript = `try{if(!location.pathname.startsWith("/admin")){var d=document.documentElement,a=localStorage.getItem("accent");if(localStorage.getItem("theme")==="light")d.dataset.theme="light";if(a&&a!=="lime")d.dataset.accent=a}}catch(e){}`;

export const metadata: Metadata = {
  title: "Eleni Tadese — Full-Stack Developer",
  description:
    "Eleni Tadese is a full-stack developer and 4th-year Computer Science & Engineering student at ASTU, building AI-powered and full-stack web applications.",
};

export const viewport: Viewport = {
  themeColor: "#090909",
  colorScheme: "dark light",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        {/* Apply the saved theme and accent before first paint so the page never flashes. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      {/* Browser extensions add attributes to <body>; that is not a real mismatch. */}
      <body className="min-h-screen bg-bg font-sans text-fg antialiased" suppressHydrationWarning>
        <a
          href="#main"
          className="fixed left-4 top-4 z-[100] -translate-y-20 bg-fg px-4 py-2 text-sm font-semibold text-bg transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
