/** Public landing page. */
import { useState, type CSSProperties } from 'react';
import { Navigate } from 'react-router';
import { useAuth } from '../../auth';
import {
  DEFAULT_AGENT_CONFIG,
  DEFAULT_SLIDER,
  getContrastingInk,
  hexToRgbTuple,
  NEUTRAL_ACCENT,
  type AgentConfig,
} from '../../types';
import { CustomizeAgentCard } from './components/CustomizeAgentCard';
import { DeployCodeCard } from './components/DeployCodeCard';
import { HeroBackdrop } from '../../components';
import { HeroNavbar } from './components/HeroNavbar';
import SplashCursor from './components/SplashCursor';
import agent from '../../assets/images/agent.png';
const ACCENT_VARS = ['--accent', '--accent-rgb', '--accent-ink', '--accent-slider'] as const;

/** Read the default theme from the page styles. */
function originalTheme(): AgentConfig {
  const root = document.documentElement;
  for (const name of ACCENT_VARS) root.style.removeProperty(name);
  const styles = getComputedStyle(root);
  const accent = styles.getPropertyValue('--accent').trim();
  const slider = Number.parseFloat(styles.getPropertyValue('--accent-slider'));
  return {
    ...DEFAULT_AGENT_CONFIG,
    themeColor: accent || DEFAULT_AGENT_CONFIG.themeColor,
    sliderValue: Number.isFinite(slider) ? slider : DEFAULT_SLIDER,
  };
}

/** Show the landing page, or send signed-in users to their agents. */
export function HomePage() {
  const { user } = useAuth();
  const [config, setConfig] = useState<AgentConfig>(originalTheme);
  const [imageError, setImageError] = useState(false);

  const activeHex = config.themeEnabled ? config.themeColor : NEUTRAL_ACCENT;
  const [r, g, b] = hexToRgbTuple(activeHex);
  const themeStyle = {
    '--accent': activeHex,
    '--accent-rgb': `${r} ${g} ${b}`,
    '--accent-ink': getContrastingInk(activeHex),
    '--accent-slider': `${config.sliderValue}%`,
  } as CSSProperties;

  if (user) return <Navigate to="/agents" replace />;

  return (
    <main
      className="relative min-h-screen w-full overflow-hidden bg-[#090A0C] text-white"
      style={themeStyle}
    >
      <SplashCursor
        contained
        rainbow={false}
        colorSpeed={0}
        colors={[activeHex]}
        intensity={0.5}
        size={0.7}
        force={0.55}
        trail={0.55}
        momentum={0.45}
        shading={0.15}
        glow={0}
        intro={false}
        zIndex={20}
      />
      <HeroBackdrop>
        {!imageError ? (
          <div className="hero-portrait-mask">
            <img
              src={agent}
              alt="Futuristic AI agent portrait wearing a glowing visor"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="hero-portrait-img"
            />
          </div>
        ) : (
          <div aria-hidden="true" className="hero-portrait-fallback" />
        )}
      </HeroBackdrop>

      {/* Foreground hero grid aligned to 84.5% centered container on desktop */}
      <div className="relative z-10 mx-auto flex min-h-screen w-full flex-col px-4 pt-5 pb-12 sm:px-6 lg:h-screen lg:min-h-[680px] lg:w-[92%] lg:px-0 lg:pt-[5.15vh] lg:pb-[7vh] xl:w-[84.5%] xl:max-w-[1620px]">
        <HeroNavbar
          onResetHome={() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

        {/* Hero main content row */}
        <div className="flex flex-1 flex-col items-center justify-between gap-8 pt-10 lg:flex-row lg:items-center lg:gap-6 lg:pt-0">
          {/* Left column: 4-line headline and CTA pair */}
          <div className="flex w-full flex-col items-start lg:mt-[2vh] lg:w-auto lg:pl-[7px]">
            <h1 className="hero-headline text-left text-[clamp(3.15rem,12.5vw,4.5rem)] text-white uppercase lg:text-[4.15rem] xl:text-[clamp(4.65rem,5.95vw,5.35rem)]">
              <span className="block">BUILD &amp;</span>
              <span className="block">DEPLOY</span>
              <span className="block">YOUR AI</span>
              <span className="block">AGENTS</span>
            </h1>
          </div>

          {/* Mobile/tablet centered portrait crop */}
          {!imageError && (
            <div className="hero-portrait-mobile-frame my-1 flex items-center justify-center lg:hidden">
              <img
                src={agent}
                alt="Futuristic AI agent portrait wearing a glowing visor"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="hero-portrait-mobile-img"
              />
            </div>
          )}

          {/* Right column: Customize Agent + Deploy to Website floating cards */}
          <div className="flex w-full flex-col items-stretch gap-4 sm:items-end lg:mt-[10vh] lg:w-auto lg:gap-[19px]">
            <CustomizeAgentCard config={config} onChange={setConfig} />
            <DeployCodeCard config={config} />
          </div>
        </div>
      </div>
    </main>
  );
}
