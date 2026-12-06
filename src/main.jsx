import { hydrateRoot } from 'react-dom/client';
import App from './App.jsx';
import './style.css';

const root = document.getElementById('root');
const sources = Object.fromEntries(Array.from(root.querySelectorAll('[data-portrait]'), picture => [picture.dataset.portrait, {
  src: picture.querySelector('img').getAttribute('src'),
  webp: picture.querySelector('source')?.getAttribute('srcset')
}]));

hydrateRoot(root, <App sources={sources} />);
