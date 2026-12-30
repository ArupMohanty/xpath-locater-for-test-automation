import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
// import reportWebVitals from './reportWebVitals'; // 1. Comment out or delete this line

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// 2. Comment out or delete this line as well
// reportWebVitals();

// Add this line to satisfy the '--isolatedModules' flag if it's not already there.
export {};