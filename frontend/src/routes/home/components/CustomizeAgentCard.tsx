/** Landing page card for previewing agent look and tone. */
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import {
  DEFAULT_ACCENT,
  hexToRgbTuple,
  normalizeHex,
  PERSONA_OPTIONS,
  sliderToHex,
  TONE_OPTIONS,
  type AgentConfig,
} from '../../../types';

interface CustomizeAgentCardProps {
  config: AgentConfig;
  onChange: (next: AgentConfig) => void;
}

interface Hsv {
  h: number;
  s: number;
  v: number;
}

/** Keep a value between 0 and 1. */
function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/** Convert a hex color to HSV. */
function hexToHsv(hex: string): Hsv {
  const [r, g, b] = hexToRgbTuple(hex).map((channel) => channel / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let hue = 0;
  if (delta !== 0) {
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue = (hue * 60 + 360) % 360;
  }
  return { h: hue, s: max === 0 ? 0 : delta / max, v: max };
}

/** Convert HSV to a hex color. */
function hsvToHex(h: number, s: number, v: number): string {
  const chroma = v * s;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const match = v - chroma;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [chroma, x, 0];
  else if (h < 120) [r, g, b] = [x, chroma, 0];
  else if (h < 180) [r, g, b] = [0, chroma, x];
  else if (h < 240) [r, g, b] = [0, x, chroma];
  else if (h < 300) [r, g, b] = [x, 0, chroma];
  else [r, g, b] = [chroma, 0, x];
  const channel = (n: number) =>
    Math.round((n + match) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(r)}${channel(g)}${channel(b)}`.toUpperCase();
}

/** Let visitors try name, persona, tone, and theme color. */
export function CustomizeAgentCard({
  config,
  onChange,
}: CustomizeAgentCardProps) {
  const [hexDraft, setHexDraft] = useState(config.themeColor);
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const configRef = useRef(config);
  configRef.current = config;

  useEffect(() => {
    setHexDraft(config.themeColor);
  }, [config.themeColor]);

  useEffect(() => {
    if (!pickerOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!pickerRef.current?.contains(event.target as Node)) setPickerOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPickerOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [pickerOpen]);

  const activeHex = normalizeHex(config.themeColor) ?? DEFAULT_ACCENT;
  const hsv = hexToHsv(activeHex);

  const applyHsv = (next: Hsv) => {
    onChange({
      ...configRef.current,
      themeColor: hsvToHex(next.h, next.s, next.v),
      themeEnabled: true,
    });
  };

  const dragSurface = (
    event: ReactPointerEvent<HTMLDivElement>,
    read: (rect: DOMRect, point: PointerEvent) => Hsv,
  ) => {
    const el = event.currentTarget;
    const update = (point: PointerEvent) => {
      applyHsv(read(el.getBoundingClientRect(), point));
    };
    update(event.nativeEvent);
    el.setPointerCapture(event.pointerId);
    const onMove = (point: PointerEvent) => update(point);
    const onUp = () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
  };

  const handleHexChange = (raw: string) => {
    const cleaned = raw.startsWith('#') ? raw : `#${raw}`;
    setHexDraft(cleaned.slice(0, 7).toUpperCase());
    const valid = normalizeHex(cleaned);
    if (valid) {
      onChange({ ...config, themeColor: valid, themeEnabled: true });
    }
  };

  const handleHexBlur = () => {
    const valid = normalizeHex(hexDraft);
    setHexDraft(valid ?? config.themeColor);
  };

  const handleSliderChange = (value: number) => {
    const nextHex = sliderToHex(value);
    onChange({
      ...config,
      sliderValue: value,
      themeColor: nextHex,
      themeEnabled: true,
    });
  };

  return (
    <section
      aria-label="Customize Agent"
      className="forge-surface relative z-20 w-full rounded-[10px] p-4 sm:w-[216px] lg:w-[196px] xl:w-[206px]"
    >
      <h2 className="mb-3 text-[13px] font-medium tracking-[-0.01em] text-[#F2F4F8]">
        Customize Agent
      </h2>

      <div className="space-y-2.5">
        {/* Name */}
        <div>
          <label
            htmlFor="agent-name"
            className="mb-1 block text-[10.5px] font-normal text-[#9097A4]"
          >
            Name
          </label>
          <input
            id="agent-name"
            type="text"
            value={config.name}
            maxLength={28}
            onChange={(e) => onChange({ ...config, name: e.target.value })}
            placeholder="Forge-1"
            className="forge-field h-[28px] w-full rounded-[5px] px-2.5 text-[11.5px] leading-none placeholder:text-[#6B7280]"
          />
        </div>

        {/* Persona */}
        <div>
          <label
            htmlFor="agent-persona"
            className="mb-1 block text-[10.5px] font-normal text-[#9097A4]"
          >
            Persona
          </label>
          <div className="relative">
            <select
              id="agent-persona"
              value={config.persona}
              onChange={(e) => onChange({ ...config, persona: e.target.value })}
              className="forge-field h-[28px] w-full cursor-pointer appearance-none rounded-[5px] pr-7 pl-2.5 text-[11.5px] leading-none"
            >
              {PERSONA_OPTIONS.map((option) => (
                <option key={option} value={option} className="bg-[#161920] text-[#E6E9EF]">
                  {option}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-2 h-3 w-3 -translate-y-1/2 text-[#9AA1AE]"
            />
          </div>
        </div>

        {/* Tone */}
        <div>
          <label
            htmlFor="agent-tone"
            className="mb-1 block text-[10.5px] font-normal text-[#9097A4]"
          >
            Tone
          </label>
          <div className="relative">
            <select
              id="agent-tone"
              value={config.tone}
              onChange={(e) => onChange({ ...config, tone: e.target.value })}
              className="forge-field h-[28px] w-full cursor-pointer appearance-none rounded-[5px] pr-7 pl-2.5 text-[11.5px] leading-none"
            >
              {TONE_OPTIONS.map((option) => (
                <option key={option} value={option} className="bg-[#161920] text-[#E6E9EF]">
                  {option}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-2 h-3 w-3 -translate-y-1/2 text-[#9AA1AE]"
            />
          </div>
        </div>

        {/* Theme Color */}
        <div className="pt-0.5">
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="agent-theme-hex"
              className="text-[10.5px] font-normal text-[#9097A4]"
            >
              Theme Color
            </label>
            <button
              type="button"
              role="switch"
              aria-checked={config.themeEnabled}
              aria-label="Toggle custom theme color"
              onClick={() =>
                onChange({ ...config, themeEnabled: !config.themeEnabled })
              }
              className="forge-focus relative inline-flex h-[13px] w-[24px] shrink-0 cursor-pointer items-center rounded-full bg-[#4A4E58] transition-colors duration-150"
            >
              <span
                className={`inline-block h-[9px] w-[9px] rounded-full transition-transform duration-150 ${
                  config.themeEnabled
                    ? 'translate-x-[13px] bg-white'
                    : 'translate-x-[2px] bg-[#9BA2AF]'
                }`}
              />
            </button>
          </div>

          <div ref={pickerRef} className="relative">
            <div className="flex items-center gap-2.5">
              <div className="forge-field flex h-[28px] shrink-0 items-center gap-1.5 rounded-[5px] px-1.5">
                <button
                  type="button"
                  aria-label="Pick theme color"
                  aria-expanded={pickerOpen}
                  onClick={() => setPickerOpen((open) => !open)}
                  className="agent-swatch forge-focus h-[14px] w-[14px] shrink-0 cursor-pointer rounded-[3px]"
                  style={{ backgroundColor: activeHex }}
                />
                <input
                  id="agent-theme-hex"
                  type="text"
                  value={hexDraft}
                  maxLength={7}
                  onChange={(e) => handleHexChange(e.target.value)}
                  onBlur={handleHexBlur}
                  spellCheck={false}
                  className="w-[52px] bg-transparent font-mono text-[10px] tracking-[-0.02em] text-[#E2E6EC] uppercase focus:outline-none"
                />
              </div>

              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={config.sliderValue}
                disabled={!config.themeEnabled}
                aria-label="Theme color hue"
                onChange={(e) => handleSliderChange(Number(e.target.value))}
                className="agent-slider min-w-0 flex-1"
              />
            </div>
            {pickerOpen && (
              <div className="absolute bottom-[calc(100%+8px)] left-0 z-30 w-full rounded-[8px] border border-[#2C313A] bg-[#12151A] p-2 shadow-[0_16px_36px_rgb(0_0_0/0.45)]">
                <div
                  className="agent-sv relative h-[88px] w-full cursor-crosshair touch-none overflow-hidden rounded-[5px]"
                  style={{ '--picker-hue': `${hsv.h}` } as CSSProperties}
                  onPointerDown={(event) => {
                    const hue = hexToHsv(
                      normalizeHex(configRef.current.themeColor) ?? DEFAULT_ACCENT,
                    ).h;
                    dragSurface(event, (rect, point) => ({
                      h: hue,
                      s: clamp01((point.clientX - rect.left) / rect.width),
                      v: 1 - clamp01((point.clientY - rect.top) / rect.height),
                    }));
                  }}
                >
                  <span
                    className="agent-picker-thumb pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
                    style={{
                      left: `${hsv.s * 100}%`,
                      top: `${(1 - hsv.v) * 100}%`,
                    }}
                  />
                </div>
                <div
                  className="agent-hue relative mx-1.5 mt-2.5 h-2 cursor-pointer touch-none rounded-full"
                  onPointerDown={(event) => {
                    const { s, v } = hexToHsv(
                      normalizeHex(configRef.current.themeColor) ?? DEFAULT_ACCENT,
                    );
                    dragSurface(event, (rect, point) => ({
                      h: clamp01((point.clientX - rect.left) / rect.width) * 360,
                      s: s === 0 ? 1 : s,
                      v: v === 0 ? 1 : v,
                    }));
                  }}
                >
                  <span
                    className="agent-picker-thumb pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
                    style={{
                      left: `${(hsv.h / 360) * 100}%`,
                      backgroundColor: hsvToHex(hsv.h, 1, 1),
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
