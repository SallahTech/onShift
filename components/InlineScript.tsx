"use client";

/*
  An inline <script> that React will not complain about.

  React warns in development whenever rendering produces a script tag, because
  scripts rendered on the client never execute. This one is only ever meant to
  run from the server-rendered HTML, so it is marked text/javascript there and
  inert text/plain in the browser; suppressHydrationWarning covers the
  difference between the two. Pattern taken from the Next.js guide on
  preventing a flash before hydration.
*/
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
