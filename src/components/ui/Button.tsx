import type { ReactNode } from "react";

type Props = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "ghost";
  size?: "md" | "sm";
  className?: string;
};

/* Square buttons: a light one for the main action, a dark hairline one for the rest. */
const base = "btn inline-flex items-center justify-center gap-2 font-semibold leading-none whitespace-nowrap";
const variants = { primary: "btn-solid", ghost: "btn-quiet" };
const sizes = { md: "px-6 py-3.5 text-sm", sm: "px-4 py-2.5 text-xs" };

export default function Button({
  href,
  children,
  variant = "primary",
  size = "md",
  className = "",
}: Props) {
  const external = /^https?:/.test(href);
  return (
    <a
      href={href}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {children}
    </a>
  );
}
