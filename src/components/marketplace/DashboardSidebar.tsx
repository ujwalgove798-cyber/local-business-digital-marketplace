import React from 'react';

export interface SidebarItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
}

interface DashboardSidebarProps {
  title: string;
  subtitle?: string;
  items: SidebarItem[];
  activeId: string;
  onSelect: (id: string) => void;
  footerAction?: React.ReactNode;
}

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  title,
  subtitle,
  items,
  activeId,
  onSelect,
  footerAction,
}) => {
  return (
    <aside className="lg:w-64 shrink-0">
      {/* Desktop vertical sidebar */}
      <div className="hidden lg:flex flex-col bg-obsidian-900 border border-ivory-100/10 rounded-sm overflow-hidden sticky top-24">
        <div className="p-5 border-b border-ivory-100/10 bg-obsidian-950/60">
          <p className="text-[10px] uppercase tracking-[0.22em] text-gold-400 font-semibold">
            {title}
          </p>
          {subtitle && (
            <p className="text-xs text-ivory-200 mt-1 truncate font-medium">{subtitle}</p>
          )}
        </div>

        <nav className="p-2 space-y-0.5" aria-label={title}>
          {items.map((item) => {
            const active = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-left text-xs rounded-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-gold-500 text-obsidian-950 font-semibold'
                    : 'text-ivory-200 hover:bg-obsidian-800 hover:text-gold-400'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="shrink-0">{item.icon}</span>
                  <span className="truncate tracking-wide">{item.label}</span>
                </span>
                {item.badge !== undefined && Number(item.badge) > 0 && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] rounded-sm tabular-nums font-bold shrink-0 ${
                      active
                        ? 'bg-obsidian-950 text-gold-400'
                        : 'bg-gold-500/15 text-gold-400 border border-gold-400/25'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {footerAction && (
          <div className="p-3 border-t border-ivory-100/10 bg-obsidian-950/40">
            {footerAction}
          </div>
        )}
      </div>

      {/* Mobile & tablet horizontal tab rail */}
      <div className="lg:hidden bg-obsidian-900 border border-ivory-100/10 rounded-sm p-2 mb-5 overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-max">
          {items.map((item) => {
            const active = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className={`inline-flex items-center gap-2 px-3 py-2 text-xs rounded-sm whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-gold-500 text-obsidian-950 font-semibold'
                    : 'text-ivory-200 hover:bg-obsidian-800'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && Number(item.badge) > 0 && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] rounded-sm tabular-nums font-bold ${
                      active ? 'bg-obsidian-950 text-gold-400' : 'bg-gold-500/20 text-gold-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
