/**
 * Words that rise in one after another on page load (CSS only).
 * `from` is the delay of the first word and `step` the gap between words, in
 * milliseconds; words from index `dimAfter` onwards are grey.
 */
export default function Words({
  text,
  from,
  step,
  dimAfter,
}: {
  text: string;
  from: number;
  step: number;
  dimAfter?: number;
}) {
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
