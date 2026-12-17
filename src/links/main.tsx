import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/links.css';
import { initJuice } from '../lib/juice';
import { LinksPage } from './LinksPage';

/* graydonwasil.com/links, its own small page (see LinksPage): none of the main site's
 * sections, engines or emulators load here. */

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LinksPage />
  </StrictMode>,
);

// Pixel sparks on every press, as on the main site.
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) initJuice();
