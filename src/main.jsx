import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { InfoPage } from './components/InfoPage.jsx';

const page = new URLSearchParams(window.location.search).get('page');
const legacyAnchor = page === 'contact' ? '#contact' : page === 'help' ? '#how-to-use' : '';
if (legacyAnchor) window.history.replaceState(null, '', `${import.meta.env.BASE_URL}${legacyAnchor}`);

const isPrivacyPage = page === 'privacy';
if (isPrivacyPage) document.title = 'Privacy policy | First Take';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isPrivacyPage ? <InfoPage /> : <App />}
  </StrictMode>
);
