import {
  Boxes,
  BatteryCharging,
  Gauge,
  Cpu,
  Cog,
  Wind,
  Flame,
  Sun,
  PackageCheck,
  Crosshair,
} from "lucide-react";
import { industrialCategories } from "@/data/industrialProductsData";
import { useI18n } from "@/lib/i18n";

const iconMap: Record<string, React.ElementType> = {
  Boxes,
  BatteryCharging,
  Gauge,
  Cpu,
  Crosshair,
  Cog,
  Wind,
  Flame,
  Sun,
  PackageCheck,
};

interface ProductsCategoryNavProps {
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  categoryCounts?: Record<string, number>;
}

export function ProductsCategoryNav({
  selectedCategory,
  onSelectCategory,
  categoryCounts,
}: ProductsCategoryNavProps) {
  const { tl } = useI18n();

  return (
    <div className="w-full overflow-x-auto py-2 scrollbar-none">
      <div className="flex items-center gap-2 min-w-max pb-2">
        {industrialCategories.map((cat) => {
          const Icon = iconMap[cat.icon] || Boxes;
          const isSelected = selectedCategory === cat.id;
          const count = categoryCounts ? (categoryCounts[cat.id] ?? 0) : cat.count;

          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`group flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all border ${
                isSelected
                  ? "bg-primary text-background border-primary shadow-glow scale-105"
                  : "bg-surface/70 border-border/80 text-muted-foreground hover:border-primary/50 hover:text-foreground hover:bg-surface"
              }`}
            >
              <Icon
                className={`size-4 shrink-0 transition-transform ${
                  isSelected ? "text-background scale-110" : "text-primary"
                }`}
              />
              <span>{tl(cat.name)}</span>
              {cat.id !== "all" && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                    isSelected
                      ? "bg-background/25 text-background"
                      : "bg-surface border border-border/60 text-muted-foreground"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
