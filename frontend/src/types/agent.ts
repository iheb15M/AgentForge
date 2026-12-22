/** Shared agent options, theme helpers, and embed snippet builders. */
export type NavSection = 'Features' | 'Agents' | 'Integrations' | 'Pricing' | 'Docs';

export interface AgentConfig {
  name: string;
  persona: string;
  tone: string;
  themeEnabled: boolean;
  themeColor: string;
  sliderValue: number;
}

export const PERSONA_OPTIONS = [
  'Customer Support',
  'Sales Specialist',
  'Technical Guide',
  'Onboarding Coach',
] as const;

export const TONE_OPTIONS = [
  'Friendly',
  'Professional',
  'Direct',
  'Enthusiastic',
] as const;

export const RESPONSE_LENGTH_OPTIONS = ['Short', 'Balanced', 'Detailed'] as const;

export const LANGUAGE_OPTIONS = ['English', 'French', 'Arabic'] as const;

export const NAV_ITEMS: NavSection[] = [
  'Features',
  'Agents',
  'Integrations',
  'Pricing',
  'Docs',
];

export const DEFAULT_ACCENT = '#E1FF4E';
export const NEUTRAL_ACCENT = '#E5E7EB';
export const DEFAULT_SLIDER = 58;

export const DEFAULT_AGENT_CONFIG: AgentConfig = {
  name: 'Forge-1',
  persona: 'Customer Support',
  tone: 'Friendly',
  themeEnabled: true,
  themeColor: DEFAULT_ACCENT,
  sliderValue: DEFAULT_SLIDER,
};

const COLOR_STOPS: Array<{ pos: number; rgb: [number, number, number] }> = [
  { pos: 0, rgb: [56, 238, 255] },
  { pos: 24, rgb: [52, 245, 190] },
  { pos: 42, rgb: [120, 255, 110] },
  { pos: 58, rgb: [225, 255, 78] },
  { pos: 74, rgb: [255, 206, 74] },
  { pos: 88, rgb: [255, 112, 92] },
  { pos: 100, rgb: [176, 128, 255] },
];

/** Convert a color channel to hex. */
function toHex(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
}

/** Map the theme slider to a hex color. */
export function sliderToHex(value: number): string {
  const clamped = Math.max(0, Math.min(100, value));
  if (Math.round(clamped) === DEFAULT_SLIDER) {
    return DEFAULT_ACCENT;
  }
  for (let i = 0; i < COLOR_STOPS.length - 1; i++) {
    const a = COLOR_STOPS[i];
    const b = COLOR_STOPS[i + 1];
    if (clamped >= a.pos && clamped <= b.pos) {
      const t = (clamped - a.pos) / (b.pos - a.pos);
      const r = a.rgb[0] + (b.rgb[0] - a.rgb[0]) * t;
      const g = a.rgb[1] + (b.rgb[1] - a.rgb[1]) * t;
      const bl = a.rgb[2] + (b.rgb[2] - a.rgb[2]) * t;
      return `#${toHex(r)}${toHex(g)}${toHex(bl)}`;
    }
  }
  return DEFAULT_ACCENT;
}

/** Return a valid #RRGGBB color, or null. */
export function normalizeHex(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
}

/** Convert a hex color to RGB channels. */
export function hexToRgbTuple(hex: string): [number, number, number] {
  const valid = normalizeHex(hex) ?? DEFAULT_ACCENT;
  const raw = valid.slice(1);
  return [
    parseInt(raw.slice(0, 2), 16),
    parseInt(raw.slice(2, 4), 16),
    parseInt(raw.slice(4, 6), 16),
  ];
}

/** Measure how far a color sits from the default accent. */
export function hexToHueDelta(hex: string): number {
  const valid = (normalizeHex(hex) ?? DEFAULT_ACCENT).toUpperCase();
  if (valid === DEFAULT_ACCENT) return 0;
  const [r, g, b] = hexToRgbTuple(valid).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  const deg = (h * 60 + 360) % 360;
  const baseHue = 70;
  return ((deg - baseHue + 540) % 360) - 180;
}

/** Pick dark or light text for a background color. */
export function getContrastingInk(hex: string): string {
  const [r, g, b] = hexToRgbTuple(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55 ? '#0A0B0D' : '#FFFFFF';
}

/** Build the home-page embed snippet. */
export function buildEmbedSnippet(config: AgentConfig): {
  display: string;
  clipboard: string;
} {
  const trimmedName = config.name.trim() || DEFAULT_AGENT_CONFIG.name;
  const isDefault =
    trimmedName === DEFAULT_AGENT_CONFIG.name &&
    config.persona === DEFAULT_AGENT_CONFIG.persona &&
    config.tone === DEFAULT_AGENT_CONFIG.tone &&
    config.themeEnabled === DEFAULT_AGENT_CONFIG.themeEnabled &&
    config.themeColor.toUpperCase() === DEFAULT_ACCENT;

  if (isDefault) {
    const simple = '<script src="agentforge.js"></script>';
    return { display: simple, clipboard: simple };
  }

  const slug = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'forge-1';
  const accent = config.themeEnabled ? config.themeColor : NEUTRAL_ACCENT;
  const escapedPersona = config.persona.replace(/"/g, '&quot;');
  const escapedTone = config.tone.replace(/"/g, '&quot;');
  const full = `<script src="agentforge.js" data-agent="${slug}" data-persona="${escapedPersona}" data-tone="${escapedTone}" data-theme="${accent}"></script>`;

  return {
    display: `<script src="agentforge.js" data-agent="${slug}"></script>`,
    clipboard: full,
  };
}
