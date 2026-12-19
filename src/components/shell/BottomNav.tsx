"use client";

import type { LucideIcon } from "lucide-react";
import type { TabId } from "@/types";

interface BottomNavProps {
  tabs: { id: TabId; label: string; icon: LucideIcon }[];
  active: TabId;
  onSelect: (id: TabId) => void;
}

export default function BottomNav({ tabs, active, onSelect }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-3 z-30 mx-3"
    >
      <ul className="mx-auto flex max-w-xl items-stretch gap-1 rounded-pill border border-stoneLine bg-linen/95 p-1 shadow-soft">
        {tabs.map(({ id, label, icon: Icon }) => {
          const isActive = id === active;
          return (
            <li key={id} className="flex-1">
              <button
                type="button"
                onClick={() => onSelect(id)}
                aria-current={isActive ? "page" : undefined}
                className={`nav-item flex min-h-[52px] w-full flex-col items-center justify-center gap-1 rounded-pill px-2 py-1.5 text-xs whitespace-nowrap transition-colors duration-calm ${
                  isActive
                    ? "bg-sage-soft font-semibold text-sage"
                    : "font-medium text-olive hover:text-ink"
                }`}
              >
                <Icon aria-hidden="true" size={20} strokeWidth={isActive ? 2.25 : 1.75} />
                <span>{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
