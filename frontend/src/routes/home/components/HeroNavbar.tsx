/** Landing page navigation. */
import { Menu, X } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router';
import { NAV_ITEMS } from '../../../types';
import logo from '../../../assets/images/logo.svg';

interface HeroNavbarProps {
  onResetHome: () => void;
}

/** Show desktop and mobile nav, plus sign-in actions. */
export function HeroNavbar({
  onResetHome,
}: HeroNavbarProps) {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = () => {
    setMobileOpen(false);
  };

  return (
    <header className="relative z-30 w-full">
      <div className="forge-surface relative flex h-[64px] items-center justify-between rounded-[14px] px-4 sm:px-5 lg:h-[72px] lg:px-[20px]">
        {/* Left: Brand lockup */}
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onResetHome();
          }}
          className="forge-focus flex shrink-0 cursor-pointer items-center gap-2.5 rounded-lg text-left whitespace-nowrap"
          aria-label="AgentForge Home"
        >
          <span className="forge-logo" style={{ '--forge-logo': `url("${logo}")` } as CSSProperties} />
        </button>

        {/* Center: Primary navigation links (dead-centered on desktop) */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 lg:absolute lg:left-1/2 lg:flex lg:-translate-x-1/2 xl:gap-9"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={handleNavClick}
              className="forge-focus shrink-0 cursor-pointer rounded text-[14.5px] font-normal tracking-[0.005em] text-[#D3D7DE] transition-colors duration-150 hover:text-white whitespace-nowrap"
            >
              {item}
            </button>
          ))}
        </nav>

        {/* Right: Auth actions */}
        <div className="hidden shrink-0 items-center gap-3.5 lg:flex">
          <button
            type="button"
            onClick={() => navigate('/sign-in')}
            className="forge-focus h-[38px] shrink-0 cursor-pointer rounded-[8px] border border-[#353B45] bg-[#14181E]/90 px-4 text-[13.5px] font-medium text-[#F2F4F8] transition-colors duration-150 hover:border-[#4E5664] hover:bg-[#1C212A] whitespace-nowrap"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => navigate('/sign-up')}
            className="forge-btn-primary forge-focus h-[38px] shrink-0 cursor-pointer rounded-[8px] px-[18px] text-[13.5px] font-semibold tracking-[-0.005em] whitespace-nowrap"
          >
            Get Started
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          className="forge-focus flex h-10 w-10 items-center justify-center rounded-lg border border-[#2F3540] bg-[#151920] text-[#E6E9EF] transition-colors hover:bg-[#1E232D] lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile navigation dropdown */}
      {mobileOpen && (
        <div className="forge-surface forge-modal-in absolute right-0 left-0 mt-2 rounded-[14px] p-4 shadow-2xl lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={handleNavClick}
                className="forge-focus flex h-11 items-center rounded-lg px-3 text-left text-[15px] font-medium text-[#D6DAE2] transition-colors hover:bg-[#1D222B] hover:text-white"
              >
                {item}
              </button>
            ))}
          </nav>
          <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[#262B34] pt-3">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate('/sign-in');
              }}
              className="forge-focus h-11 cursor-pointer rounded-[8px] border border-[#353B45] bg-[#161A21] text-[14px] font-medium text-white transition-colors hover:bg-[#1F252F]"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate('/sign-up');
              }}
              className="forge-btn-primary forge-focus h-11 cursor-pointer rounded-[8px] text-[14px] font-semibold"
            >
              Get Started
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
