import { useState, useMemo } from "react";
import { Check, ChevronsUpDown, Hash, FolderOpen } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command, CommandEmpty, CommandGroup, CommandInput,
  CommandItem, CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface GuildChannel {
  id: string;
  name: string;
  type: number;
  parentId?: string | null;
  position?: number;
}

export interface GuildRole {
  id: string;
  name: string;
  color: number;
  memberCount?: number;
}

// ─── ChannelSelect ────────────────────────────────────────────────────────────

interface ChannelSelectProps {
  value: string;
  onChange: (value: string) => void;
  channels: GuildChannel[];
  placeholder?: string;
  allowNone?: boolean;
  noneLabel?: string;
  filterTypes?: number[];
  className?: string;
}

export function ChannelSelect({
  value,
  onChange,
  channels,
  placeholder = "اختر قناة...",
  allowNone = true,
  noneLabel = "بدون قناة",
  filterTypes = [0],
  className,
}: ChannelSelectProps) {
  const [open, setOpen] = useState(false);

  const grouped = useMemo(() => {
    const catMap = new Map<string, GuildChannel>();
    for (const c of channels) {
      if (c.type === 4) catMap.set(c.id, c);
    }

    const items = channels
      .filter(c => filterTypes.includes(c.type))
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

    const groups: Array<{ cat: GuildChannel | null; items: GuildChannel[] }> = [];
    const catGroups = new Map<string, GuildChannel[]>();
    const uncategorized: GuildChannel[] = [];

    for (const c of items) {
      if (c.parentId && catMap.has(c.parentId)) {
        const existing = catGroups.get(c.parentId);
        if (existing) existing.push(c);
        else catGroups.set(c.parentId, [c]);
      } else {
        uncategorized.push(c);
      }
    }

    if (uncategorized.length) groups.push({ cat: null, items: uncategorized });

    const sortedCats = [...catMap.values()]
      .filter(cat => catGroups.has(cat.id))
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

    for (const cat of sortedCats) {
      groups.push({ cat, items: catGroups.get(cat.id) ?? [] });
    }

    return groups;
  }, [channels, filterTypes]);

  const selected = channels.find(c => c.id === value && filterTypes.includes(c.type));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "w-full flex items-center justify-between gap-2 px-3.5 h-11 rounded-xl border text-sm transition-all",
            "bg-white/[0.03] border-white/[0.08] text-white/90 hover:bg-white/[0.05] hover:border-white/[0.12]",
            open && "border-violet-500/50 bg-white/[0.05]",
            className
          )}
        >
          <span className="flex items-center gap-2 min-w-0 flex-1 text-start">
            {selected ? (
              <>
                {selected.type === 4
                  ? <FolderOpen className="w-3.5 h-3.5 text-white/30 flex-shrink-0" />
                  : <Hash className="w-3.5 h-3.5 text-white/30 flex-shrink-0" />
                }
                <span className="truncate">{selected.name}</span>
              </>
            ) : (
              <span className="text-white/30 text-xs italic">{placeholder}</span>
            )}
          </span>
          <ChevronsUpDown className="w-4 h-4 text-white/25 flex-shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="p-0 border-white/[0.1] bg-[#0e0e18] shadow-2xl"
        style={{ width: "var(--radix-popover-trigger-width)" }}
        align="start"
      >
        <Command className="bg-transparent" shouldFilter={true}>
          <div className="border-b border-white/[0.06]">
            <CommandInput
              placeholder="بحث..."
              className="h-9 text-white/90 placeholder:text-white/30 bg-transparent border-0 text-sm"
            />
          </div>
          <CommandList className="max-h-[260px] overflow-y-auto scrollbar-thin">
            <CommandEmpty className="py-4 text-center text-xs text-white/30">لا توجد نتائج</CommandEmpty>
            {allowNone && (
              <CommandGroup className="p-1">
                <CommandItem
                  value="__none__ بدون قناة"
                  onSelect={() => { onChange(""); setOpen(false); }}
                  className="flex items-center gap-2 px-3 py-2 text-rose-400/80 text-xs cursor-pointer rounded-lg aria-selected:bg-rose-500/10"
                >
                  <Check className={cn("w-3.5 h-3.5 flex-shrink-0", !value ? "opacity-100" : "opacity-0")} />
                  {noneLabel}
                </CommandItem>
              </CommandGroup>
            )}
            {grouped.map(({ cat, items }, gi) => (
              <CommandGroup
                key={cat?.id ?? "__uncategorized__"}
                heading={cat?.name.toUpperCase()}
                className={cn(
                  "p-1",
                  gi > 0 && cat && "border-t border-white/[0.04] mt-1 pt-1",
                  "[&_[cmdk-group-heading]]:text-[9px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:text-white/25 [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:uppercase"
                )}
              >
                {items.map(c => (
                  <CommandItem
                    key={c.id}
                    value={`${c.name} ${c.id}`}
                    onSelect={() => { onChange(c.id); setOpen(false); }}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 text-sm rounded-lg cursor-pointer",
                      "text-white/70 aria-selected:bg-white/[0.06] aria-selected:text-white",
                      cat && "pl-5",
                      value === c.id && "bg-violet-500/15 text-violet-300 aria-selected:bg-violet-500/20"
                    )}
                  >
                    {c.type === 4
                      ? <FolderOpen className="w-3.5 h-3.5 text-white/25 flex-shrink-0" />
                      : <Hash className="w-3.5 h-3.5 text-white/25 flex-shrink-0" />
                    }
                    <span className="truncate flex-1">{c.name}</span>
                    <Check className={cn("w-3.5 h-3.5 flex-shrink-0", value === c.id ? "opacity-100 text-violet-400" : "opacity-0")} />
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ─── RoleSelect ───────────────────────────────────────────────────────────────

interface RoleSelectProps {
  value: string;
  onChange: (value: string) => void;
  roles: GuildRole[];
  placeholder?: string;
  allowNone?: boolean;
  noneLabel?: string;
  className?: string;
}

function roleHex(color: number): string {
  return color ? `#${color.toString(16).padStart(6, "0")}` : "#64748b";
}

export function RoleSelect({
  value,
  onChange,
  roles,
  placeholder = "اختر رتبة...",
  allowNone = true,
  noneLabel = "بدون رتبة",
  className,
}: RoleSelectProps) {
  const [open, setOpen] = useState(false);
  const selected = roles.find(r => r.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "w-full flex items-center justify-between gap-2 px-3.5 h-11 rounded-xl border text-sm transition-all",
            "bg-white/[0.03] border-white/[0.08] text-white/90 hover:bg-white/[0.05] hover:border-white/[0.12]",
            open && "border-violet-500/50 bg-white/[0.05]",
            className
          )}
        >
          <span className="flex items-center gap-2 min-w-0 flex-1 text-start">
            {selected ? (
              <>
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0 shadow-sm"
                  style={{ background: roleHex(selected.color), boxShadow: `0 0 6px ${roleHex(selected.color)}66` }}
                />
                <span className="truncate">{selected.name}</span>
              </>
            ) : (
              <span className="text-white/30 text-xs italic">{placeholder}</span>
            )}
          </span>
          <ChevronsUpDown className="w-4 h-4 text-white/25 flex-shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="p-0 border-white/[0.1] bg-[#0e0e18] shadow-2xl"
        style={{ width: "var(--radix-popover-trigger-width)" }}
        align="start"
      >
        <Command className="bg-transparent" shouldFilter={true}>
          <div className="border-b border-white/[0.06]">
            <CommandInput
              placeholder="بحث..."
              className="h-9 text-white/90 placeholder:text-white/30 bg-transparent border-0 text-sm"
            />
          </div>
          <CommandList className="max-h-[260px] overflow-y-auto scrollbar-thin">
            <CommandEmpty className="py-4 text-center text-xs text-white/30">لا توجد نتائج</CommandEmpty>
            {allowNone && (
              <CommandGroup className="p-1">
                <CommandItem
                  value="__none__ بدون رتبة"
                  onSelect={() => { onChange(""); setOpen(false); }}
                  className="flex items-center gap-2 px-3 py-2 text-rose-400/80 text-xs cursor-pointer rounded-lg aria-selected:bg-rose-500/10"
                >
                  <Check className={cn("w-3.5 h-3.5 flex-shrink-0", !value ? "opacity-100" : "opacity-0")} />
                  {noneLabel}
                </CommandItem>
              </CommandGroup>
            )}
            <CommandGroup className="p-1">
              {roles.map(r => (
                <CommandItem
                  key={r.id}
                  value={`${r.name} ${r.id}`}
                  onSelect={() => { onChange(r.id); setOpen(false); }}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2 text-sm rounded-lg cursor-pointer",
                    "text-white/70 aria-selected:bg-white/[0.06] aria-selected:text-white",
                    value === r.id && "bg-violet-500/15 text-violet-300 aria-selected:bg-violet-500/20"
                  )}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ background: roleHex(r.color) }}
                  />
                  <span className="truncate flex-1">{r.name}</span>
                  <Check className={cn("w-3.5 h-3.5 flex-shrink-0", value === r.id ? "opacity-100 text-violet-400" : "opacity-0")} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
