import React, { useMemo, useState } from 'react';
import { generateLocators, Locator } from '../utils/locatorGenerator';

interface LocatorPanelProps {
  element: HTMLElement | null;
}

const LocatorPanel: React.FC<LocatorPanelProps> = ({ element }) => {
  const [copiedType, setCopiedType] = useState<string | null>(null);

  const locators = useMemo(() => (element ? generateLocators(element) : []), [element]);

  const handleCopy = (locator: Locator) => {
    navigator.clipboard.writeText(locator.value).then(() => {
      setCopiedType(locator.type);
      setTimeout(() => setCopiedType(null), 2000);
    }).catch(err => console.error('Failed to copy text: ', err));
  };

  if (!element) {
    return (
      <aside className="locator-panel">
        <h2>Locator Options</h2>
        <p>Click an element on the page to see its locators.</p>
      </aside>
    );
  }

  return (
    <aside className="locator-panel">
      <h2>Locator Options for &lt;{element.tagName.toLowerCase()}&gt;</h2>

      {/* Add this conditional rendering block */}
      {locators.length > 0 ? (
        <ul>
          {locators.map((locator) => (
            <li key={locator.type}>
              <strong>{locator.type}:</strong>
              <div className="locator-input-group">
                <input
                  type="text"
                  readOnly
                  value={locator.value}
                  onClick={(e) => e.currentTarget.select()}
                />
                <button onClick={() => handleCopy(locator)}>
                  {copiedType === locator.type ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>No stable locators could be generated for this element.</p>
      )}
    </aside>
  );
};

export default LocatorPanel;