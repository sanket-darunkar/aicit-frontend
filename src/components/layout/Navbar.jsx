import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ANNOUNCEMENTS } from '../../config/siteConfig.js';
import { useLang } from '../../i18n/LanguageContext.jsx';

// ── Language Switcher ─────────────────────────────────────────
function LanguageSwitcher() {
  const { lang, setLang } = useLang();
  const options = [
    { code: 'en', label: 'EN' },
    { code: 'mr', label: 'मर' },
    { code: 'hi', label: 'हि' },
  ];
  return (
    <div className="flex items-center gap-0.5 bg-white/8 rounded-lg p-0.5 border border-white/10">
      {options.map(({ code, label }) => (
        <button
          key={code}
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          aria-label={`Switch language to ${code}`}
          className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all duration-150 leading-none
            ${lang === code
              ? 'bg-white text-primary-900 shadow-sm'
              : 'text-white/70 hover:text-white'}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

// ── Tricolor Recognition Bar ──────────────────────────────────
function RecognitionBar() {
  return (
    <div className="bg-[#0b1838]">
      <div className="flex h-[2.5px]">
        <div className="flex-1 bg-[#FF9933]" />
        <div className="flex-1 bg-white" />
        <div className="flex-1 bg-[#138808]" />
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5">
        <div className="flex items-center justify-center gap-2">
          <span className="text-sm leading-none" aria-hidden="true">🇮🇳</span>
          <p className="text-xs font-semibold text-white/90 tracking-wide">
            Recognised by the{' '}
            <span className="text-gold-400 font-bold">Government of India</span>
            <span className="hidden sm:inline"> — Ministry of Corporate Affairs</span>
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Announcement Bar ──────────────────────────────────────────
function AnnouncementBar() {
  const items = ANNOUNCEMENTS;
  if (!items?.length) return null;

  const Row = () => (
    <span className="ticker-content text-xs font-medium tracking-wide text-white/90 px-4">
      {items.map((item, i) => (
        <span key={i} className="inline-flex items-center">
          <span className="text-gold-400 mx-3" aria-hidden="true">◆</span>
          {item}
        </span>
      ))}
    </span>
  );

  return (
    <div className="bg-primary-950 border-b border-white/5 py-1.5 overflow-hidden">
      <div className="ticker-wrap" aria-label="Announcements" role="marquee">
        <Row />
        <Row />
      </div>
    </div>
  );
}

// ── Logo ──────────────────────────────────────────────────────
function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 flex-shrink-0 group" aria-label="AICIT – Home">
      <div className="w-9 h-9 rounded-lg overflow-hidden bg-white/10 flex items-center justify-center flex-shrink-0">
        <img
          src="/logos/AICIT-logo.png"
          alt="AICIT Logo"
          className="w-full h-full object-contain"
          onError={e => { e.target.style.display = 'none'; }}
        />
      </div>
      <div className="flex flex-col leading-none">
        <span className="font-heading font-extrabold text-white text-[1.1rem] tracking-wider leading-none">
          AICIT
        </span>
        <span className="text-blue-200/70 text-[8.5px] font-medium tracking-tight uppercase mt-0.5 leading-none">
          All India Council for IT
        </span>
      </div>
    </Link>
  );
}

// ── Desktop Nav Link ──────────────────────────────────────────
function DesktopLink({ to, label }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `text-[13px] font-medium px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-all duration-150
         ${isActive
           ? 'text-white bg-white/10'
           : 'text-blue-100/85 hover:text-white hover:bg-white/8'}`
      }
    >
      {label}
    </NavLink>
  );
}

// ── Careers Nav Link (highlighted) ───────────────────────────
function CareersLink({ label }) {
  const location = useLocation();
  const isActive = location.pathname.startsWith('/careers');
  return (
    <NavLink
      to="/careers"
      className={`text-[13px] font-semibold px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-all duration-150
        flex items-center gap-1.5
        ${isActive
          ? 'text-gold-300 bg-gold-500/15'
          : 'text-gold-300/80 hover:text-gold-200 hover:bg-gold-500/10'}`}
    >
      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M6 6V5a3 3 0 013-3h2a3 3 0 013 3v1h2a2 2 0 012 2v3.57A22.952 22.952 0 0110 13a22.95 22.95 0 01-8-1.43V8a2 2 0 012-2h2zm2-1a1 1 0 011-1h2a1 1 0 011 1v1H8V5zm1 5a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd"/>
        <path d="M2 13.692V16a2 2 0 002 2h12a2 2 0 002-2v-2.308A24.974 24.974 0 0110 15c-2.796 0-5.487-.46-8-1.308z"/>
      </svg>
      {label}
    </NavLink>
  );
}

// ── Login Dropdown ────────────────────────────────────────────
function LoginDropdown({ t }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  useEffect(() => {
    const h = e => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        className="flex items-center gap-1.5 text-[13px] font-medium text-white/80 hover:text-white
                   px-3 py-1.5 border border-white/20 rounded-lg hover:border-white/40
                   hover:bg-white/8 transition-all duration-150"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/>
        </svg>
        {t('nav.login')}
        <svg className={`w-3 h-3 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/>
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-card-hover
                        border border-gray-100 py-1.5 z-50 animate-fade-in">
          <Link to="/institute/login" onClick={() => setOpen(false)}
            className="flex items-center gap-3 px-4 py-2.5 hover:bg-primary-50 transition-colors group">
            <span className="w-8 h-8 rounded-lg bg-primary-100 flex items-center justify-center flex-shrink-0
                             group-hover:bg-primary-200 transition-colors">
              <svg className="w-4 h-4 text-primary-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21"/>
              </svg>
            </span>
            <div>
              <div className="text-[13px] font-semibold text-gray-900">{t('nav.instituteLogin')}</div>
              <div className="text-xs text-gray-400">{t('nav.forRegistered')}</div>
            </div>
          </Link>
          <div className="mx-4 my-1 h-px bg-gray-100" />
          <Link to="/admin/login" onClick={() => setOpen(false)}
            className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors group">
            <span className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0
                             group-hover:bg-gray-200 transition-colors">
              <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"/>
              </svg>
            </span>
            <div>
              <div className="text-[13px] font-semibold text-gray-900">{t('nav.adminLogin')}</div>
              <div className="text-xs text-gray-400">{t('nav.mcaStaffOnly')}</div>
            </div>
          </Link>
        </div>
      )}
    </div>
  );
}

// ── Mobile Menu ───────────────────────────────────────────────
function MobileMenu({ isOpen, onClose, navLinks, t }) {
  if (!isOpen) return null;

  return (
    <div className="lg:hidden bg-primary-950 border-t border-white/5 shadow-2xl">
      <nav className="px-2 py-3" aria-label="Mobile navigation">
        {navLinks.map(({ to, labelKey, isCareers }) => (
          <NavLink key={to} to={to} onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-3 rounded-xl text-sm font-medium transition-colors mb-0.5
               ${isActive
                 ? isCareers
                   ? 'text-gold-300 bg-gold-500/15'
                   : 'text-white bg-primary-800'
                 : isCareers
                   ? 'text-gold-300/80 hover:text-gold-200 hover:bg-gold-500/10'
                   : 'text-blue-100/80 hover:text-white hover:bg-white/6'}`}
          >
            {isCareers && (
              <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6 6V5a3 3 0 013-3h2a3 3 0 013 3v1h2a2 2 0 012 2v3.57A22.952 22.952 0 0110 13a22.95 22.95 0 01-8-1.43V8a2 2 0 012-2h2zm2-1a1 1 0 011-1h2a1 1 0 011 1v1H8V5zm1 5a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd"/>
                <path d="M2 13.692V16a2 2 0 002 2h12a2 2 0 002-2v-2.308A24.974 24.974 0 0110 15c-2.796 0-5.487-.46-8-1.308z"/>
              </svg>
            )}
            {t(labelKey)}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 pb-5 pt-2 border-t border-white/5 space-y-2.5">
        <Link to="/institute/login" onClick={onClose}
          className="flex items-center justify-center gap-2 w-full py-2.5 border border-white/20
                     text-white text-sm font-medium rounded-xl hover:bg-white/8 transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21"/>
          </svg>
          {t('nav.instituteLogin')}
        </Link>
        <Link to="/register-institute" onClick={onClose}
          className="flex items-center justify-center gap-2 w-full py-2.5 bg-gold-500
                     hover:bg-gold-400 text-white text-sm font-semibold rounded-xl transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/>
          </svg>
          {t('nav.registerInstitute')}
        </Link>
      </div>
    </div>
  );
}

// ── Main Navbar ───────────────────────────────────────────────
export default function Navbar() {
  const { t } = useLang();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onResize = () => { if (window.innerWidth >= 1024) setMenuOpen(false); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const navLinks = [
    { to: '/',                    labelKey: 'nav.home' },
    { to: '/about',               labelKey: 'nav.about' },
    { to: '/student-information', labelKey: 'nav.studentInfo' },
    { to: '/verify',              labelKey: 'nav.verify' },
    { to: '/courses',             labelKey: 'nav.courses' },
    { to: '/careers',             labelKey: 'nav.careers', isCareers: true },
    { to: '/gallery',             labelKey: 'nav.gallery' },
    { to: '/contact',             labelKey: 'nav.contact' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full">
      <RecognitionBar />
      <AnnouncementBar />

      {/* Main bar */}
      <div className={`bg-gradient-to-r from-primary-900 via-primary-800 to-primary-900 transition-shadow duration-200
                       ${scrolled ? 'shadow-lg shadow-primary-950/40' : ''}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-14 gap-3">

            {/* Logo */}
            <Logo />

            {/* Desktop nav — centered */}
            <nav className="hidden lg:flex items-center gap-0.5 flex-1 justify-center"
                 aria-label="Main navigation">
              {navLinks.map(({ to, labelKey, isCareers }) =>
                isCareers
                  ? <CareersLink key={to} label={t(labelKey)} />
                  : <DesktopLink key={to} to={to} label={t(labelKey)} />
              )}
            </nav>

            {/* Right actions */}
            <div className="hidden lg:flex items-center gap-2 flex-shrink-0">
              <LanguageSwitcher />
              <LoginDropdown t={t} />
              <Link to="/register-institute"
                className="inline-flex items-center gap-1.5 bg-gold-500 hover:bg-gold-400 text-white
                           text-[13px] font-semibold px-3.5 py-1.5 rounded-lg transition-colors shadow-sm">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/>
                </svg>
                {t('nav.registerInstitute')}
              </Link>
            </div>

            {/* Mobile: lang + hamburger */}
            <div className="lg:hidden flex items-center gap-2 ml-auto">
              <LanguageSwitcher />
              <button
                type="button"
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(v => !v)}
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/8 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  {menuOpen
                    ? <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
                    : <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16"/>}
                </svg>
              </button>
            </div>

          </div>
        </div>
      </div>

      <MobileMenu isOpen={menuOpen} onClose={() => setMenuOpen(false)} navLinks={navLinks} t={t} />
    </header>
  );
}
