
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Music2,
  MoonStar,
  Palette,
  Sparkles,
  LogIn,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useEffect, useRef, useState } from 'react';
import { FloatingIcons } from './FloatingIcons';

const MUSIC_FILE = '/music/vihaan-song.mp3';

export function Layout() {
  const { theme, setTheme } = useTheme();

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.45);

  const audio = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audio.current) {
      audio.current.volume = volume;
      audio.current.muted = muted;

      if (playing) {
        audio.current.play().catch(() => setPlaying(false));
      } else {
        audio.current.pause();
      }
    }
  }, [playing, volume, muted]);

  return (
    <>
      <FloatingIcons />
      <header className="topbar">
        <Link className="brand" to="/">
          <span className="brand-mark">✦</span>
          <span>
            Vihaan's Memory Book
            <small>little moments, forever</small>
          </span>
        </Link>

        <nav>
          <NavLink to="/sky">Night Sky</NavLink>
          <NavLink to="/wall">Memory Wall</NavLink>
          <NavLink to="/compare">Then & Now</NavLink>
          <NavLink to="/slideshow">Journey</NavLink>
          <NavLink to="/birthday">Birthday</NavLink>
        </nav>

        <div className="header-actions">
          <label className="theme-select" title="Change theme">
            <Palette size={16} />

            <select
              aria-label="Choose theme"
              value={theme}
              onChange={e =>
                setTheme(e.target.value as 'heirloom' | 'starry' | 'sky')
              }
            >
              <option value="heirloom">Heirloom</option>
              <option value="starry">Starry night</option>
              <option value="sky">Sky blue</option>
            </select>
          </label>

          <div className="music-controls">
            <button
              className="icon-button"
              aria-label={playing ? 'Pause music' : 'Play music'}
              onClick={() => setPlaying(!playing)}
            >
              <Music2 size={16} />
            </button>

            <button
              className="icon-button music-mute"
              aria-label={muted ? 'Unmute music' : 'Mute music'}
              onClick={() => setMuted(!muted)}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            <input
              aria-label="Music volume"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={e => setVolume(Number(e.target.value))}
            />
          </div>

          <Link className="login-link" to="/creator-login" aria-label="Creator Login">
            <LogIn size={15} />
            <span className="login-text">Creator Login</span>
          </Link>

          <audio
            ref={audio}
            src={MUSIC_FILE}
            loop
            preload="auto"
          />
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="footer">
        <span>Made with all the love in the world</span>
        <Sparkles size={15} />
        <span>For Vihaan, always.</span>
      </footer>
    </>
  );
}

export function PageTitle({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="page-title">
      {eyebrow && (
        <span className="eyebrow">
          <MoonStar size={14} />
          {eyebrow}
        </span>
      )}

      <h1>{title}</h1>

      {subtitle && <p>{subtitle}</p>}
      <div className="title-ornament" aria-hidden="true"><span /><i>✦</i><span /></div>
    </div>
  );
}
