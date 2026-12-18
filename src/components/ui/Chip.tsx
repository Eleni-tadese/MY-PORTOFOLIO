export default function Chip({
  children,
  tone = "solid",
}: {
  children: React.ReactNode;
  tone?: "solid" | "outline";
}) {
  return (
    <span
      className={`inline-block px-3 py-1 text-xs text-muted ${
        tone === "solid" ? "border border-border bg-surface-2" : "border border-border"
      }`}
    >
      {children}
    </span>
  );
}
