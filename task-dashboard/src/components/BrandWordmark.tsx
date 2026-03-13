import { WOWFLOW_BRAND } from "@/lib/brand";

interface BrandWordmarkProps {
  compact?: boolean;
}

export function BrandWordmark({ compact = false }: BrandWordmarkProps) {
  return (
    <span className={`brandWordmark ${compact ? "brandWordmarkCompact" : ""}`} aria-label={WOWFLOW_BRAND.appName}>
      <span className="brandWordmarkSegment brandWordmarkSegmentWow">{WOWFLOW_BRAND.wordmark.wowText}</span>
      <span className="brandWordmarkSegment brandWordmarkSegmentFlow">{WOWFLOW_BRAND.wordmark.flowText}</span>
    </span>
  );
}
