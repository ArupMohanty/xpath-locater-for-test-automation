// packages/app/src/utils/htmlProcessor.ts

/**
 * Processes a raw HTML string from a "live" DOM to make it usable within the tool's iframe.
 * It strips all scripts, removes CSP tags, injects a <base> tag, and adds our locator-finding script.
 * @param html The raw HTML string of the page (ideally from DevTools "Copy outerHTML").
 * @param originalUrl The original URL of the page where the HTML was copied from.
 * @returns A processed HTML string ready for the iframe's srcDoc.
 */
export const processPastedHtml = (html: string, originalUrl: string): string => {
  if (!html) return '';

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // --- THIS IS THE CRITICAL FIX ---
  // 1. Remove ALL script tags from the document. We don't want the original site's
  //    JavaScript to run, as we already have the final rendered HTML.
  doc.querySelectorAll('script').forEach(script => {
    script.remove();
  });

  // 2. Find and remove any Content-Security-Policy meta tags.
  const cspTags = doc.querySelectorAll('meta[http-equiv="Content-Security-Policy"]');
  cspTags.forEach(tag => {
    console.log('Removing restrictive CSP meta tag:', tag);
    tag.remove();
  });

  // 3. Inject <base> tag to ensure relative paths for CSS, images, etc., work correctly.
  if (originalUrl) {
    try {
      const baseHref = new URL(originalUrl).origin;
      if (!doc.head.querySelector('base')) {
        const baseTag = doc.createElement('base');
        baseTag.href = baseHref;
        doc.head.prepend(baseTag);
      }
    } catch (e) {
      console.error("Invalid Original URL provided. Asset paths may be broken.", e);
    }
  }

  // 4. Inject our own locator-finding script into the cleaned-up body.
  const injectedScript = `
      <script>
        window.__LOCATOR_MODE_ENABLED__ = false;
        window.addEventListener('message', (event) => {
          if (event.data?.type === 'SET_LOCATOR_MODE') {
            window.__LOCATOR_MODE_ENABLED__ = event.data.enabled;
          }
        });
        document.addEventListener('click', (e) => {
          if (window.__LOCATOR_MODE_ENABLED__) {
            e.preventDefault();
            e.stopPropagation();
            const targetElement = e.target;
            window.parent.postMessage({
              type: 'element-selected',
              outerHTML: targetElement.outerHTML,
              tagName: targetElement.tagName
            }, '*');
            return;
          }
          // Navigation is disabled in static HTML mode.
        }, true);
      </script>
    `;

  const scriptFragment = doc.createRange().createContextualFragment(injectedScript);
  doc.body.append(scriptFragment);

  return doc.documentElement.outerHTML;
};