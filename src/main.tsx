import {createRoot} from 'react-dom/client';
import {MotionConfig} from 'motion/react';
import Home from './pages/Home';
import Admin from './admin/Admin';
import './styles/main.css';

const path = location.pathname.replace(/\/$/, '') || '/';
createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    {path === '/' ? <Home/> : path === '/admin' ? <Admin/> :
      <main className="center"><h1>404</h1><p>This page does not exist.</p><a className="btn" href="/">Back home</a></main>}
  </MotionConfig>);
