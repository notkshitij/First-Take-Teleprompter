import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { InfoPage, infoPages } from './components/InfoPage.jsx';

const page = new URLSearchParams(window.location.search).get('page');
const isInfoPage = Object.hasOwn(infoPages, page);
if (isInfoPage) document.title = `${infoPages[page]} | First Take`;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isInfoPage ? <InfoPage page={page} /> : <App />}
  </StrictMode>
);
