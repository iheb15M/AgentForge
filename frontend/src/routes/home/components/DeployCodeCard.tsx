/** Landing page card that shows a sample embed snippet. */
import { Copy } from 'lucide-react';
import { buildEmbedSnippet, type AgentConfig } from '../../../types';

interface DeployCodeCardProps {
  config: AgentConfig;
}

/** Show the sample deploy snippet for the previewed agent. */
export function DeployCodeCard({ config }: DeployCodeCardProps) {
  const { display, clipboard } = buildEmbedSnippet(config);

  return (
    <section
      aria-label="Deploy to Website"
      className="forge-surface w-full rounded-[10px] px-4 py-3 sm:w-[332px] lg:w-[330px] xl:w-[346px]"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[13px] font-medium tracking-[-0.01em] text-[#F2F4F8] whitespace-nowrap">
          Deploy to Website
        </h2>
        <button
          type="button"
          disabled
          className="inline-flex h-[24px] shrink-0 cursor-not-allowed items-center gap-1.5 rounded-[5px] border border-[#353B45] bg-[#1C2027] px-2 text-[10.5px] font-medium text-[#D9DDE4] opacity-45 whitespace-nowrap"
        >
          <Copy className="h-3 w-3 text-[#B6BDC8]" aria-hidden="true" />
          <span>Copy Code</span>
        </button>
      </div>

      <code
        title={clipboard}
        className="mt-1.5 block truncate font-mono text-[11px] font-normal tracking-[-0.01em] text-[#B8C0CA] xl:text-[11.5px]"
      >
        {display}
      </code>
    </section>
  );
}
