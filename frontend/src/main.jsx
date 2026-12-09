import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { DisplayPreferencesProvider } from './context/DisplayPreferences';
import './index.css';
import './display.css';
import './responsive.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <DisplayPreferencesProvider><App /></DisplayPreferencesProvider>
  </React.StrictMode>
);
