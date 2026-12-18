import { createRoot } from 'react-dom/client';
import Home from './Home';
import '../styles/common.scss';
import './home.scss';

createRoot(document.getElementById('app')!).render(<Home />);
