import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Suspense, lazy, useEffect } from 'react';
import Home from './pages/Home';

// Only the home page is in the first download. The rest load as separate chunks, and are fetched
// quietly once the home page has settled so that navigating to them is still instant.
const loadProfile = () => import('./pages/Profile');
const loadQuiz = () => import('./pages/Quiz');
const loadTeam = () => import('./pages/Team');
const Profile = lazy(loadProfile);
const Quiz = lazy(loadQuiz);
const Team = lazy(loadTeam);
if (typeof window !== 'undefined') {
  const warm = () => { loadProfile(); loadTeam(); loadQuiz(); };
  'requestIdleCallback' in window ? setTimeout(() => requestIdleCallback(warm), 3000) : setTimeout(warm, 4000);
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

// Feeds the cursor-light CSS variables; skipped on touch and when motion is reduced.
function useCursorLight() {
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0, x = 0, y = 0;
    const flush = () => { raf = 0; document.body.style.setProperty('--px', `${x}px`); document.body.style.setProperty('--py', `${y}px`); };
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; raf ||= requestAnimationFrame(flush); };
    addEventListener('pointermove', move, { passive: true });
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, []);
}

export default function App() {
  useCursorLight();
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="bar">
        <Link to="/" className="brand" aria-label="Pokédex home">
          <span className="ball" aria-hidden="true" />
          <span>Pokédex</span>
        </Link>
        <nav aria-label="Main">
          <NavLink to="/" end>Browse</NavLink>
          <NavLink to="/team">Team builder</NavLink>
          <NavLink to="/quiz">Quiz</NavLink>
        </nav>
      </header>
      <ScrollToTop />
      <Suspense fallback={<main id="main" className="wrap" aria-busy="true" />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/pokemon/:id" element={<Profile />} />
        <Route path="/team" element={<Team />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
      <footer className="foot">
        Data from <a href="https://pokeapi.co">PokéAPI</a>. Pokémon and its names belong to Nintendo, Game Freak and Creatures. This is a fan project.
      </footer>
    </>
  );
}

function NotFound() {
  return (
    <main id="main" className="wrap">
      <h1 className="title">That page doesn’t exist</h1>
      <p className="lede"><Link to="/">Go back to the Pokédex</Link> and search from there.</p>
    </main>
  );
}
