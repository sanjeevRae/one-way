import {
  Bot,
  Cloud,
  Code2,
  Database,
  Gem,
  Globe,
  LineChart,
  Megaphone,
  Palette,
  PenTool,
  Search,
  ShieldCheck,
  Smartphone,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

/** CMS services store a Lucide icon name (see SERVICE_ICONS in lib/sections). */
export const SERVICE_ICON_MAP: Record<string, LucideIcon> = {
  Code2,
  Smartphone,
  Bot,
  PenTool,
  Palette,
  Gem,
  Megaphone,
  Globe,
  Cloud,
  Database,
  LineChart,
  ShieldCheck,
  Search,
  UsersRound,
};

export function ServiceIcon({
  name,
  size = 26,
}: {
  name: string;
  size?: number;
}) {
  const Icon = SERVICE_ICON_MAP[name] ?? Code2;
  return <Icon size={size} strokeWidth={2.2} aria-hidden="true" />;
}
