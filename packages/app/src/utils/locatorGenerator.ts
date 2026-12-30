export interface Locator {
  type: 'ID' | 'CSS Selector' | 'XPath' | 'Data-TestID';
  value: string;
}

/**
 * Generates a list of stable locators for a given HTML element,
 * prioritizing language-independent and unique attributes.
 */
export function generateLocators(element: HTMLElement): Locator[] {
  const locators: Locator[] = [];

  // 1. ID (if it exists and is reasonably stable)
  if (element.id && !isDynamic(element.id)) {
    locators.push({ type: 'ID', value: `#${element.id}` });
  }

  // 2. Prioritize 'data-testid' or similar attributes
  const testId = getTestAttribute(element);
  if (testId) {
    // Make the selector dynamic based on the attribute found
    locators.push({ type: 'Data-TestID', value: `[${testId.attribute}="${testId.value}"]` });
  }

  // 3. Generate a smart CSS Selector
  const cssSelector = generateSmartCssSelector(element);
  // Avoid adding a duplicate if it's the same as the ID selector
  if (cssSelector && !locators.some(l => l.value === cssSelector)) {
    locators.push({ type: 'CSS Selector', value: cssSelector });
  }

  // 4. Generate a full, stable XPath
  const xpath = generateStableXPath(element);
  if (xpath) {
    locators.push({ type: 'XPath', value: xpath });
  }

  return locators;
}

function getTestAttribute(element: HTMLElement): { attribute: string; value: string } | null {
  // Removed 'id' from this list as it's handled separately with higher priority
  const testIdAttributes = ['data-testid', 'data-cy', 'data-test'];
  for (const attribute of testIdAttributes) {
    const value = element.getAttribute(attribute);
    if (value && !isDynamic(value)) {
      return { attribute, value };
    }
  }
  return null;
}

function isDynamic(value: string): boolean {
  // Expanded regex to catch more common dynamic patterns:
  // - More than 5 digits in a row
  // - Looks like a hash (e.g., 'a1b2c3d4')
  // - Common framework patterns
  const dynamicPatterns = [
    /[0-9]{5,}/,
    /^[a-f0-9]{8,}$/i,
    /^(css|sc)-[a-zA-Z0-9]+$/,
  ];
  return dynamicPatterns.some(pattern => pattern.test(value));
}

function generateSmartCssSelector(element: HTMLElement): string | null {
  const tagName = element.tagName.toLowerCase();
  const stableClasses = Array.from(element.classList)
    .filter(cn => !isDynamic(cn)) // Filter out potentially dynamic classes
    .join('.');

  if (stableClasses) {
    return `${tagName}.${stableClasses}`;
  }
  return null;
}

/**
 * Generates a robust XPath by walking up the DOM tree, preferring IDs
 * and calculating sibling indexes for stability.
 */
function generateStableXPath(element: HTMLElement | null): string {
  if (!element || element.nodeType !== 1) return '';

  // If the element has a stable ID, use it directly and stop.
  if (element.id && !isDynamic(element.id)) {
    return `//${element.tagName.toLowerCase()}[@id='${element.id}']`;
  }

  // If we reach the body, we're at the top of our relevant tree.
  if (element.tagName === 'BODY') {
    return '/html/body';
  }

  // Calculate the element's index among its siblings of the same tag.
  let siblingIndex = 1;
  let sibling = element.previousElementSibling;
  while (sibling) {
    if (sibling.tagName === element.tagName) {
      siblingIndex++;
    }
    sibling = sibling.previousElementSibling;
  }

  const parentXPath = generateStableXPath(element.parentElement);
  // Only add the index if there are multiple siblings of the same type
  const hasMultipleSiblings = element.parentElement?.querySelectorAll(element.tagName).length ?? 0 > 1;
  const indexPart = hasMultipleSiblings ? `[${siblingIndex}]` : '';

  return `${parentXPath}/${element.tagName.toLowerCase()}${indexPart}`;
}