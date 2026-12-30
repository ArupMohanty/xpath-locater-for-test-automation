// packages/app/src/App.tsx
import React, { useState, useEffect } from 'react';
import WebpageViewer from './components/WebpageViewer';
import LocatorPanel from './components/LocatorPanel';
import { processPastedHtml } from './utils/htmlProcessor';
import './index.css';

function App() {
  // Existing state
  const [url, setUrl] = useState<string>('');
  const [inputValue, setInputValue] = useState<string>('http://toscrape.com/');
  const [selectedElement, setSelectedElement] = useState<HTMLElement | null>(null);
  const [isLocatorMode, setIsLocatorMode] = useState(false);

  // State for "Load from Source" feature
  const [htmlSource, setHtmlSource] = useState<string>('');
  const [originalUrlForSource, setOriginalUrlForSource] = useState<string>('https://www.cheapflights.co.uk/');
  const [processedHtml, setProcessedHtml] = useState<string>('');

  // Centralized message handler
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'element-selected') {
        const { outerHTML } = event.data;
        if (outerHTML) {
          const tempContainer = document.createElement('div');
          tempContainer.innerHTML = outerHTML;
          const element = tempContainer.firstElementChild as HTMLElement;
          if (element) {
            setSelectedElement(element);
          }
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  // Handler for the URL proxy form
  const handleUrlSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const proxyUrl = `http://localhost:5001/proxy?url=${encodeURIComponent(inputValue)}`;
    setUrl(proxyUrl);
    setProcessedHtml(''); // Clear static HTML when loading a URL
    setSelectedElement(null);
  };

  // Handler for the "Load from Source" form
  const handleLoadFromSource = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const finalHtml = processPastedHtml(htmlSource, originalUrlForSource);
    setProcessedHtml(finalHtml);
    setUrl(''); // Clear proxy URL when loading static HTML
    setSelectedElement(null);
  };

  // Initial page load
  useEffect(() => {
    const initialProxyUrl = `http://localhost:5001/proxy?url=${encodeURIComponent(inputValue)}`;
    setUrl(initialProxyUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputValue]);

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Locator Generator</h1>
        <div className="mode-controls">
          <button onClick={() => setIsLocatorMode(false)} disabled={!isLocatorMode}>
            Clickable Mode
          </button>
          <button onClick={() => setIsLocatorMode(true)} disabled={isLocatorMode}>
            Locator Finding Mode
          </button>
        </div>
        <form onSubmit={handleUrlSubmit} className="url-form">
          <input
            type="text"
            name="urlInput"
            placeholder="Enter URL to Proxy"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
          />
          <button type="submit" className="button">Load via Proxy</button>
        </form>
      </header>

      <div className="source-loader-container">
        <form onSubmit={handleLoadFromSource} className="source-form">
          <div className="source-inputs">
            <input
              type="text"
              placeholder="Original Page URL (for correct asset paths)"
              value={originalUrlForSource}
              onChange={(e) => setOriginalUrlForSource(e.target.value)}
            />
            <textarea
              placeholder="Paste full page HTML source here (from DevTools 'Copy outerHTML')"
              value={htmlSource}
              onChange={(e) => setHtmlSource(e.target.value)}
            />
          </div>
          <button type="submit" className="button">Load from Source</button>
        </form>
      </div>

      <main className="main-content">
        <WebpageViewer
          url={url}
          processedHtml={processedHtml}
          isLocatorMode={isLocatorMode}
        />
        <LocatorPanel element={selectedElement} />
      </main>
    </div>
  );
}

export default App;