/**
 * Client-side pre-hydration sanitizer.
 * Removes browser extension form-detection attributes (such as `fdprocessedid`
 * injected by password managers / autofill scanners) before React hydration
 * diffs SSR HTML attributes against initial client render props.
 */
function stripExtensionHydrationAttributes(): void {
  if (typeof document === "undefined") return;
  try {
    const stamped = document.querySelectorAll("[fdprocessedid]");
    stamped.forEach((el) => el.removeAttribute("fdprocessedid"));
  } catch {
    // Ignore DOM read/write issues safely
  }
}

stripExtensionHydrationAttributes();

export {};
