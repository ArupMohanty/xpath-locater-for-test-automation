// packages/app/src/components/WebpageViewer.tsx
import React, { useEffect, useRef, useState } from 'react';

interface WebpageViewerProps {
  url: string;
  processedHtml: string; // New prop for static HTML
  isLocatorMode: boolean;
}

const WebpageViewer: React.FC<WebpageViewerProps> = ({ url, processedHtml, isLocatorMode }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isIframeLoaded, setIsIframeLoaded] = useState(false);

  // This effect sends the mode command to the iframe. It works for both src and srcDoc.
  useEffect(() => {
    const iframe = iframeRef.current;
    if (isIframeLoaded && iframe && iframe.contentWindow) {
      console.log(`[WebpageViewer] Sending mode update to iframe: ${isLocatorMode}`);
      iframe.contentWindow.postMessage(
        { type: 'SET_LOCATOR_MODE', enabled: isLocatorMode },
        '*'
      );
    }
  }, [isLocatorMode, isIframeLoaded]);

  // When the source (URL or static HTML) changes, reset the loaded state.
  useEffect(() => {
    setIsIframeLoaded(false);
  }, [url, processedHtml]);

  const handleIframeLoad = () => {
    console.log('[WebpageViewer] Iframe onLoad event fired.');
    setIsIframeLoaded(true);
  };

  // Determine if there is any content to display
  const hasContent = url || processedHtml;

  if (!hasContent) {
    return <div className="viewer-container">Enter a URL or paste HTML to begin.</div>;
  }

  return (
    <div className="viewer-container">
      <iframe
        ref={iframeRef}
        // --- Conditional Rendering Logic ---
        src={url ? url : undefined}
        srcDoc={processedHtml ? processedHtml : undefined}
        title="Webpage Viewer"
        sandbox="allow-same-origin allow-scripts allow-forms"
        onLoad={handleIframeLoad}
      />
    </div>
  );
};

export default WebpageViewer;