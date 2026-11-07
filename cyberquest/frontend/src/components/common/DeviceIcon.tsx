import {
  Camera,
  Info,
  Laptop,
  Printer,
  Router,
  Smartphone,
  Tv,
  type LucideIcon,
} from "lucide-react";
import type { DeviceCategory } from "../../types";

const CATEGORY_ICONS: Record<DeviceCategory, LucideIcon> = {
  router: Router,
  laptop: Laptop,
  smartphone: Smartphone,
  tv: Tv,
  camera: Camera,
  printer: Printer,
  other: Info,
};

export function DeviceIcon({
  category,
  className,
}: {
  category: DeviceCategory;
  className?: string;
}) {
  const Icon = CATEGORY_ICONS[category];
  return <Icon aria-hidden="true" className={className} />;
}
