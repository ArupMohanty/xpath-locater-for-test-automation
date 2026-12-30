// packages/server/src/server.ts
import express from 'express';
import cors from 'cors';
import * as cheerio from 'cheerio';
import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { Page } from 'puppeteer';
import { URL } from 'url';

puppeteer.use(StealthPlugin());

const app = express();
const port = 5001;

app.use(cors());
app.use(express.json());

const handleCookieBanners = async (page: Page) => {
  console.log('[server] Checking for cookie banners with high-fidelity stealth click...');
  try {
    const keywords = ["Accept", "Allow all", "I agree", "Got it", "OK", "Accept all"];

    const selectors = keywords.flatMap(keyword => [
      `pierce/button:text-is("${keyword}", "i")`,
      `button:text-is("${keyword}", "i")`,
      `pierce/a:text-is("${keyword}", "i")`,
      `a:text-is("${keyword}", "i")`,
    ]);

    const targetSelector = await Promise.race(
      selectors.map(selector =>
        page.waitForSelector(selector, { visible: true, timeout: 5000 }).then(() => selector)
      )
    );

    if (targetSelector) {
      console.log(`[server] Found cookie button with selector: ${targetSelector}. Simulating stealth click.`);
      await page.click(targetSelector);
      console.log('[server] Cookie banner likely dismissed.');
      await page.waitForTimeout(1500);
    }
  } catch (error) {
    if (error instanceof Error && error.name.includes('Timeout')) {
        console.log('[server] No cookie banner found within the 5-second timeout.');
    } else {
        console.log('[server] An unexpected error occurred while searching for cookie banners.');
    }
  }
};


app.get('/proxy', async (req, res) => {
  const targetUrl = req.query.url as string;

  if (!targetUrl) {
    return res.status(400).send('URL query parameter is required.');
  }

  try {
    new URL(targetUrl);
  } catch (error) {
    console.error(`[server] Invalid URL received: ${targetUrl}`);
    return res.status(400).send('Invalid URL format.');
  }

  let browser = null;
  try {
    console.log(`[server] Launching STEALTH headless browser for: ${targetUrl}`);
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const page = await browser.newPage();

    // --- THIS IS THE ULTIMATE SOLUTION ---
    // Inject this script before any page scripts run to defeat frame-busting.
    await page.evaluateOnNewDocument(() => {
      // By redefining 'self', we trick the page's security checks.
      // It will now believe it is the top-level window, not an iframe.
      Object.defineProperty(window, 'self', {
        get: () => window.top,
      });
    });

    await page.goto(targetUrl, { waitUntil: 'networkidle0', timeout: 60000 });
    console.log(`[server] Page loaded. Capturing content.`);

    await handleCookieBanners(page);

    const renderedHtml = await page.content();
    const $ = cheerio.load(renderedHtml);

    const baseHref = new URL(targetUrl).origin;
    if ($('head base').length === 0) {
      $('head').prepend(`<base href="${baseHref}">`);
    }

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
          const anchor = e.target.closest('a');
          if (anchor && anchor.href) {
            e.preventDefault();
            e.stopPropagation();
            window.parent.postMessage({
              type: 'NAVIGATE_REQUEST',
              url: anchor.href
            }, '*');
          }
        }, true);
      </script>
    `;

    $('body').append(injectedScript);

    res.removeHeader('X-Frame-Options');
    res.removeHeader('Content-Security-Policy');

    res.send($.html());
    console.log(`[server] Successfully served proxied page.`);

  } catch (error) {
    console.error(`[server] Proxy error for URL: ${targetUrl}`, error);
    if (error instanceof Error && error.name === 'TimeoutError') {
      res.status(504).send('Failed to load the page: The request timed out. The site may be too slow or complex.');
    } else {
      res.status(500).send('Failed to fetch or process the URL. The site may be too complex or protected.');
    }
  } finally {
    if (browser) {
      await browser.close();
      console.log(`[server] Headless browser closed.`);
    }
  }
});

app.listen(port, () => {
  console.log(`[server]: Server is running at http://localhost:${port}`);
});