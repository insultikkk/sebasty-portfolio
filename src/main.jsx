import { hydrateRoot } from 'react-dom/client';
import App from './App.jsx';
import './style.css';

const root = document.getElementById('root');
const sources = Object.fromEntries(Array.from(root.querySelectorAll('[data-portrait]'), image => [image.dataset.portrait, image.getAttribute('src')]));

hydrateRoot(root, <App sources={sources} />);
