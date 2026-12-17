import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/links.css';
import { LinksPage } from './LinksPage';

/* graydonwasil.com/links, its own small page (see LinksPage): none of the main site's
 * sections, engines or emulators load here. */

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LinksPage />
  </StrictMode>,
);
