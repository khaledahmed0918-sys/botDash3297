import { useState, useEffect, useRef, useCallback, useId } from "react";
import { useFullGuildData, useGuildMutate } from "@/lib/guild-api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { ChannelSelect } from "@/components/selects";
import {
  PartyPopper, Upload, Save, User, ImageIcon, Move, Type, Trash2,
  Layout, Sparkles, Plus, ChevronDown, ChevronRight, AlertCircle,
  Palette, GripVertical, X,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const CW = 800, CH = 300;

// ── Types ─────────────────────────────────────────────────────────────────────
interface TextOverlay {
  id: string;
  text: string;
  x: number;
  y: number;
  size: number;
  colorMode: "solid" | "gradient";
  color: string;
  gradientColors: string[];
  gradientAngle: number;
  fontWeight: "normal" | "bold";
}

interface Coords {
  avatarX: number; avatarY: number; avatarSize: number;
  nameX: number; nameY: number; nameSize: number; nameColor: string;
  nameColorMode: "solid" | "gradient";
  nameGradientColors: string[];
  nameGradientAngle: number;
  textOverlays: TextOverlay[];
}

const DEFAULT_COORDS: Coords = {
  avatarX: 150, avatarY: 150, avatarSize: 120,
  nameX: 460, nameY: 140, nameSize: 36, nameColor: "#ffffff",
  nameColorMode: "solid", nameGradientColors: ["#a855f7", "#6366f1"],
  nameGradientAngle: 90, textOverlays: [],
};

// ── Gradient color stop editor ─────────────────────────────────────────────
function GradientEditor({
  colors, angle, onChange,
}: {
  colors: string[];
  angle: number;
  onChange: (colors: string[], angle: number) => void;
}) {
  const addColor = () => onChange([...colors, "#ffffff"], angle);
  const removeColor = (i: number) => {
    if (colors.length <= 2) return;
    const next = [...colors];
    next.splice(i, 1);
    onChange(next, angle);
  };
  const updateColor = (i: number, c: string) => {
    const next = [...colors];
    next[i] = c;
    onChange(next, angle);
  };

  const preview = `linear-gradient(${angle}deg, ${colors.join(", ")})`;

  return (
    <div className="space-y-3">
      <div className="h-6 rounded-lg border border-white/10" style={{ background: preview }} />
      <div className="flex items-center gap-3">
        <span className="text-[11px] text-white/40 uppercase tracking-wider w-14 shrink-0">Angle</span>
        <input
          type="range" min={0} max={360} value={angle}
          onChange={e => onChange(colors, Number(e.target.value))}
          className="flex-1 accent-violet-500 h-1.5 cursor-pointer"
        />
        <input
          type="number" min={0} max={360} value={angle}
          onChange={e => onChange(colors, Number(e.target.value))}
          className="w-14 h-7 text-center text-[11px] bg-white/[0.04] border border-white/[0.08] rounded-lg font-mono text-white/90 outline-none focus:border-violet-500/50"
        />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-white/40 uppercase tracking-wider">Colors</span>
          <button
            onClick={addColor}
            className="flex items-center gap-1 text-[10px] text-violet-400 hover:text-violet-300 transition-colors"
          >
            <Plus className="w-3 h-3" /> Add
          </button>
        </div>
        {colors.map((c, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              type="color" value={c}
              onChange={e => updateColor(i, e.target.value)}
              className="w-8 h-7 cursor-pointer rounded-lg border-0 bg-transparent p-0"
            />
            <input
              value={c}
              onChange={e => updateColor(i, e.target.value)}
              className="flex-1 h-7 text-[11px] bg-white/[0.04] border border-white/[0.08] rounded-lg font-mono px-2 text-white/80 outline-none focus:border-violet-500/50"
            />
            <button
              onClick={() => removeColor(i)}
              disabled={colors.length <= 2}
              className="w-6 h-6 rounded-md hover:bg-red-500/20 text-white/30 hover:text-red-400 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Color control (solid / gradient toggle) ────────────────────────────────
function ColorControl({
  label,
  colorMode, color, gradientColors, gradientAngle,
  onChange,
}: {
  label: string;
  colorMode: "solid" | "gradient";
  color: string;
  gradientColors: string[];
  gradientAngle: number;
  onChange: (mode: "solid" | "gradient", color: string, gColors: string[], gAngle: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const preview = colorMode === "gradient"
    ? `linear-gradient(${gradientAngle}deg, ${gradientColors.join(", ")})`
    : color;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-white/40 uppercase tracking-wider">{label}</span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onChange("solid", color, gradientColors, gradientAngle)}
            className={cn("text-[10px] px-2 py-0.5 rounded-md transition-all", colorMode === "solid" ? "bg-violet-500/20 text-violet-400 border border-violet-500/30" : "text-white/30 hover:text-white/60")}
          >
            Solid
          </button>
          <button
            onClick={() => onChange("gradient", color, gradientColors, gradientAngle)}
            className={cn("text-[10px] px-2 py-0.5 rounded-md transition-all", colorMode === "gradient" ? "bg-violet-500/20 text-violet-400 border border-violet-500/30" : "text-white/30 hover:text-white/60")}
          >
            Gradient
          </button>
        </div>
      </div>

      {colorMode === "solid" ? (
        <div className="flex items-center gap-2">
          <input
            type="color" value={color}
            onChange={e => onChange("solid", e.target.value, gradientColors, gradientAngle)}
            className="w-10 h-8 cursor-pointer rounded-lg border-0 bg-transparent p-0 shrink-0"
          />
          <input
            value={color}
            onChange={e => onChange("solid", e.target.value, gradientColors, gradientAngle)}
            className="flex-1 h-8 text-[11px] bg-white/[0.04] border border-white/[0.08] rounded-lg font-mono px-2 text-white/80 outline-none focus:border-violet-500/50"
          />
        </div>
      ) : (
        <div className="space-y-2">
          <button
            onClick={() => setOpen(v => !v)}
            className="w-full flex items-center gap-2 p-2 rounded-xl bg-white/[0.03] border border-white/[0.07] hover:bg-white/[0.06] transition-all"
          >
            <div className="flex-1 h-5 rounded-md" style={{ background: preview }} />
            {open ? <ChevronDown className="w-3.5 h-3.5 text-white/30" /> : <ChevronRight className="w-3.5 h-3.5 text-white/30" />}
          </button>
          {open && (
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] animate-fade-in">
              <GradientEditor
                colors={gradientColors}
                angle={gradientAngle}
                onChange={(c, a) => onChange("gradient", color, c, a)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── CoordRow (slider + number) ─────────────────────────────────────────────
function CoordRow({
  label, value, onChange, min = 0, max = 800, step = 1,
}: {
  label: string; value: number; onChange: (v: number) => void;
  min?: number; max?: number; step?: number;
}) {
  return (
    <div className="flex items-center gap-3 group/row">
      <span className="text-[11px] font-bold text-white/40 w-16 shrink-0 text-right uppercase tracking-wider group-hover/row:text-white/60 transition-colors">{label}</span>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="flex-1 accent-violet-500 h-1.5 cursor-pointer bg-white/5 rounded-full appearance-none transition-all hover:bg-white/10"
      />
      <input
        type="number" min={min} max={max} step={step} value={value}
        onChange={e => {
          const v = Number(e.target.value);
          if (!isNaN(v)) onChange(Math.max(min, Math.min(max, v)));
        }}
        className="w-16 h-8 text-center text-[11px] bg-white/[0.03] border border-white/[0.08] rounded-xl font-mono text-white/90 focus:border-violet-500/50 focus:bg-white/[0.06] transition-all outline-none"
      />
    </div>
  );
}

// ── Welcome Preview ────────────────────────────────────────────────────────
function WelcomePreview({
  bgSrc, coords, testAvatarSrc, testUsername, activeOverlayId,
  onCoordsChange, onSelectOverlay,
}: {
  bgSrc: string;
  coords: Coords;
  testAvatarSrc: string;
  testUsername: string;
  activeOverlayId: string | null;
  onCoordsChange: (c: Coords) => void;
  onSelectOverlay: (id: string | null) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [dragging, setDragging] = useState<"avatar" | "name" | string | null>(null);
  const offsetRef = useRef({ dx: 0, dy: 0 });

  // Track container size for proper scaling
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(entries => {
      const w = entries[0]!.contentRect.width;
      setScale(w / CW);
    });
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  const getPos = useCallback((e: MouseEvent | TouchEvent): { x: number; y: number } => {
    const inner = innerRef.current;
    if (!inner) return { x: 0, y: 0 };
    const rect = inner.getBoundingClientRect();
    const cx = "touches" in e ? e.touches[0]!.clientX : (e as MouseEvent).clientX;
    const cy = "touches" in e ? e.touches[0]!.clientY : (e as MouseEvent).clientY;
    return {
      x: Math.round((cx - rect.left) / scale),
      y: Math.round((cy - rect.top) / scale),
    };
  }, [scale]);

  const startDrag = (type: "avatar" | "name" | string, originX: number, originY: number) =>
    (e: React.MouseEvent | React.TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const inner = innerRef.current;
      if (!inner) return;
      const rect = inner.getBoundingClientRect();
      const cx = "touches" in e.nativeEvent ? (e.nativeEvent as TouchEvent).touches[0]!.clientX : (e as React.MouseEvent).clientX;
      const cy = "touches" in e.nativeEvent ? (e.nativeEvent as TouchEvent).touches[0]!.clientY : (e as React.MouseEvent).clientY;
      offsetRef.current = {
        dx: (cx - rect.left) / scale - originX,
        dy: (cy - rect.top) / scale - originY,
      };
      setDragging(type);
    };

  // Attach move/up handlers only while dragging
  useEffect(() => {
    if (!dragging) return;

    const onMove = (e: MouseEvent | TouchEvent) => {
      e.preventDefault();
      const { x, y } = getPos(e);
      const nx = Math.max(0, Math.min(CW, x - offsetRef.current.dx));
      const ny = Math.max(0, Math.min(CH, y - offsetRef.current.dy));

      if (dragging === "avatar") {
        onCoordsChange({ ...coords, avatarX: Math.round(nx), avatarY: Math.round(ny) });
      } else if (dragging === "name") {
        onCoordsChange({ ...coords, nameX: Math.round(nx), nameY: Math.round(ny) });
      } else {
        const overlays = coords.textOverlays.map(t =>
          t.id === dragging ? { ...t, x: Math.round(nx), y: Math.round(ny) } : t
        );
        onCoordsChange({ ...coords, textOverlays: overlays });
      }
    };

    const onUp = () => setDragging(null);

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onUp);

    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
    };
  }, [dragging, coords, getPos, onCoordsChange]);

  const avatarSrc = testAvatarSrc || "https://cdn.discordapp.com/embed/avatars/0.png";
  const nameFgStyle = coords.nameColorMode === "gradient"
    ? {
        background: `linear-gradient(${coords.nameGradientAngle}deg, ${coords.nameGradientColors.join(", ")})`,
        WebkitBackgroundClip: "text" as const,
        WebkitTextFillColor: "transparent" as const,
        backgroundClip: "text" as const,
      }
    : { color: coords.nameColor };

  return (
    <div
      ref={wrapRef}
      className="relative w-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl"
      style={{ aspectRatio: `${CW}/${CH}`, touchAction: "none", userSelect: "none" }}
      onTouchStart={e => { if (dragging) e.preventDefault(); }}
    >
      {/* Scaled inner canvas */}
      <div
        ref={innerRef}
        style={{
          position: "absolute",
          top: 0, left: 0,
          width: CW, height: CH,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          overflow: "hidden",
        }}
      >
        {/* Background */}
        {bgSrc
          ? <img src={bgSrc} alt="bg" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          : <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, #1a1b1e 0%, #141517 50%, #0c0d0e 100%)" }} />
        }
        <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.30)" }} />

        {/* Avatar */}
        <div
          style={{
            position: "absolute",
            left: coords.avatarX - coords.avatarSize / 2,
            top: coords.avatarY - coords.avatarSize / 2,
            width: coords.avatarSize,
            height: coords.avatarSize,
            borderRadius: "50%",
            overflow: "hidden",
            boxShadow: `0 0 0 3px rgba(255,255,255,0.9), 0 0 20px rgba(0,0,0,0.6)`,
            cursor: dragging === "avatar" ? "grabbing" : "grab",
            zIndex: 10,
            transition: dragging === "avatar" ? "none" : "box-shadow 0.2s",
          }}
          onMouseDown={startDrag("avatar", coords.avatarX, coords.avatarY)}
          onTouchStart={startDrag("avatar", coords.avatarX, coords.avatarY)}
        >
          <img src={avatarSrc} alt="avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>

        {/* Name */}
        <div
          style={{
            position: "absolute",
            left: coords.nameX,
            top: coords.nameY,
            transform: "translate(-50%, -50%)",
            fontSize: coords.nameSize,
            fontWeight: "bold",
            whiteSpace: "nowrap",
            cursor: dragging === "name" ? "grabbing" : "grab",
            zIndex: 10,
            textShadow: "0 4px 12px rgba(0,0,0,0.8), 0 2px 4px rgba(0,0,0,0.5)",
            ...nameFgStyle,
            ...(coords.nameColorMode === "gradient" ? { display: "inline-block" } : {}),
          }}
          onMouseDown={startDrag("name", coords.nameX, coords.nameY)}
          onTouchStart={startDrag("name", coords.nameX, coords.nameY)}
        >
          {testUsername || "Username"}
        </div>

        {/* Text Overlays */}
        {coords.textOverlays.map(ov => {
          const isActive = activeOverlayId === ov.id;
          const fgStyle = ov.colorMode === "gradient"
            ? {
                background: `linear-gradient(${ov.gradientAngle}deg, ${ov.gradientColors.join(", ")})`,
                WebkitBackgroundClip: "text" as const,
                WebkitTextFillColor: "transparent" as const,
                backgroundClip: "text" as const,
              }
            : { color: ov.color };

          return (
            <div
              key={ov.id}
              style={{
                position: "absolute",
                left: ov.x,
                top: ov.y,
                transform: "translate(-50%, -50%)",
                fontSize: ov.size,
                fontWeight: ov.fontWeight,
                whiteSpace: "nowrap",
                cursor: dragging === ov.id ? "grabbing" : "grab",
                zIndex: isActive ? 20 : 10,
                textShadow: "0 4px 12px rgba(0,0,0,0.8)",
                outline: isActive ? "2px solid rgba(139,92,246,0.8)" : "none",
                outlineOffset: 4,
                borderRadius: 4,
                padding: "2px 4px",
                ...fgStyle,
                ...(ov.colorMode === "gradient" ? { display: "inline-block" } : {}),
              }}
              onMouseDown={e => { onSelectOverlay(ov.id); startDrag(ov.id, ov.x, ov.y)(e); }}
              onTouchStart={e => { onSelectOverlay(ov.id); startDrag(ov.id, ov.x, ov.y)(e); }}
            >
              {ov.text || "Text"}
            </div>
          );
        })}

        {/* Footer hint */}
        <div style={{
          position: "absolute", bottom: 0, left: 0, right: 0,
          padding: "6px 12px",
          background: "rgba(0,0,0,0.55)",
          backdropFilter: "blur(4px)",
          borderTop: "1px solid rgba(255,255,255,0.05)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", display: "flex", alignItems: "center", gap: 6 }}>
            Drag avatar, name, or text
          </span>
          <span style={{ fontSize: 10, color: "rgba(255,255,255,0.2)", fontFamily: "monospace" }}>800 × 300</span>
        </div>
      </div>
    </div>
  );
}

// ── Text Overlay Editor panel ──────────────────────────────────────────────
function TextOverlayPanel({
  overlays, activeId, onChange, onSelectId,
}: {
  overlays: TextOverlay[];
  activeId: string | null;
  onChange: (overlays: TextOverlay[]) => void;
  onSelectId: (id: string | null) => void;
}) {
  const uid = useId();
  const addOverlay = () => {
    const id = `${uid}-${Date.now()}`;
    const newOv: TextOverlay = {
      id, text: "New Text",
      x: CW / 2, y: CH / 2,
      size: 28, colorMode: "solid", color: "#ffffff",
      gradientColors: ["#a855f7", "#6366f1"],
      gradientAngle: 90, fontWeight: "normal",
    };
    onChange([...overlays, newOv]);
    onSelectId(id);
  };

  const updateOverlay = (id: string, patch: Partial<TextOverlay>) => {
    onChange(overlays.map(o => o.id === id ? { ...o, ...patch } : o));
  };

  const removeOverlay = (id: string) => {
    onChange(overlays.filter(o => o.id !== id));
    if (activeId === id) onSelectId(null);
  };

  const active = overlays.find(o => o.id === activeId) ?? null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-[11px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
          <Type className="w-3.5 h-3.5" /> Text Overlays
        </Label>
        <button
          onClick={addOverlay}
          className="flex items-center gap-1.5 text-[11px] text-violet-400 hover:text-violet-300 px-2.5 py-1 rounded-lg bg-violet-500/10 hover:bg-violet-500/15 border border-violet-500/20 transition-all"
        >
          <Plus className="w-3 h-3" /> Add Text
        </button>
      </div>

      {/* List */}
      {overlays.length === 0 ? (
        <div className="text-center py-5 rounded-xl border border-dashed border-white/[0.07] text-white/25 text-[12px]">
          No text overlays — click Add Text
        </div>
      ) : (
        <div className="space-y-1">
          {overlays.map(ov => (
            <button
              key={ov.id}
              onClick={() => onSelectId(activeId === ov.id ? null : ov.id)}
              className={cn(
                "w-full flex items-center gap-2 px-3 py-2 rounded-xl border transition-all text-left",
                activeId === ov.id
                  ? "bg-violet-500/10 border-violet-500/30 text-white"
                  : "bg-white/[0.02] border-white/[0.06] text-white/60 hover:bg-white/[0.04]"
              )}
            >
              <GripVertical className="w-3.5 h-3.5 text-white/20 shrink-0" />
              <span className="flex-1 text-[12px] truncate">{ov.text || "(empty)"}</span>
              <span className="text-[10px] text-white/30 shrink-0">{ov.size}px</span>
              <button
                onClick={e => { e.stopPropagation(); removeOverlay(ov.id); }}
                className="w-5 h-5 rounded-md hover:bg-red-500/20 text-white/20 hover:text-red-400 flex items-center justify-center transition-all"
              >
                <X className="w-3 h-3" />
              </button>
            </button>
          ))}
        </div>
      )}

      {/* Active overlay editor */}
      {active && (
        <div className="p-4 rounded-xl bg-white/[0.03] border border-violet-500/20 space-y-4 animate-fade-in">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-1 h-4 rounded bg-violet-500" />
            <span className="text-[11px] font-bold text-violet-400 uppercase tracking-wider">Editing: {active.text || "(empty)"}</span>
          </div>

          {/* Text content */}
          <div className="space-y-1.5">
            <Label className="text-[10px] text-white/40 uppercase tracking-wider">Text</Label>
            <Input
              value={active.text}
              onChange={e => updateOverlay(active.id, { text: e.target.value })}
              className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 h-9 text-sm focus:border-violet-500/50"
            />
          </div>

          {/* Position */}
          <div className="space-y-2">
            <CoordRow label="X" value={active.x} onChange={v => updateOverlay(active.id, { x: v })} min={0} max={CW} />
            <CoordRow label="Y" value={active.y} onChange={v => updateOverlay(active.id, { y: v })} min={0} max={CH} />
            <CoordRow label="Size" value={active.size} onChange={v => updateOverlay(active.id, { size: v })} min={8} max={120} />
          </div>

          {/* Font weight */}
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-white/40 uppercase tracking-wider w-16 shrink-0">Weight</span>
            <div className="flex gap-2">
              {(["normal", "bold"] as const).map(w => (
                <button
                  key={w}
                  onClick={() => updateOverlay(active.id, { fontWeight: w })}
                  className={cn("text-[11px] px-3 py-1 rounded-lg border capitalize transition-all", active.fontWeight === w ? "bg-violet-500/20 border-violet-500/30 text-violet-400" : "border-white/[0.08] text-white/40 hover:text-white/70")}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          {/* Color */}
          <ColorControl
            label="Text Color"
            colorMode={active.colorMode}
            color={active.color}
            gradientColors={active.gradientColors}
            gradientAngle={active.gradientAngle}
            onChange={(mode, c, gc, ga) => updateOverlay(active.id, {
              colorMode: mode, color: c, gradientColors: gc, gradientAngle: ga,
            })}
          />
        </div>
      )}
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function WelcomePage({ guildId }: { guildId: string }) {
  const { data, isLoading } = useFullGuildData(guildId);
  const mutate = useGuildMutate(guildId, "welcome");
  const { toast } = useToast();
  const bgFileRef = useRef<HTMLInputElement>(null);
  const avatarFileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    welcomeEnabled: false,
    welcomeChannelId: "",
    welcomeMessage: "",
    welcomeImageUrl: "",
    welcomeImageEnabled: false,
    mergeImageWithMessage: false,
  });
  const [coords, setCoords] = useState<Coords>(DEFAULT_COORDS);
  const [localBg, setLocalBg] = useState("");
  const [testAvatarSrc, setTestAvatarSrc] = useState("");
  const [testUsername, setTestUsername] = useState("Username");
  const [isDirty, setIsDirty] = useState(false);
  const [activeOverlayId, setActiveOverlayId] = useState<string | null>(null);

  const origForm = useRef<typeof form | null>(null);
  const origCoords = useRef<Coords>(DEFAULT_COORDS);

  useEffect(() => {
    if (data) {
      const f = {
        welcomeEnabled: !!data.welcomeEnabled,
        welcomeChannelId: data.welcomeChannelId ?? "",
        welcomeMessage: data.welcomeMessage ?? "",
        welcomeImageUrl: data.welcomeImageUrl ?? "",
        welcomeImageEnabled: !!data.welcomeImageEnabled,
        mergeImageWithMessage: !!data.mergeImageWithMessage,
      };
      const raw = data.welcomeImageCoords as any ?? {};
      const c: Coords = {
        avatarX: raw.avatarX ?? DEFAULT_COORDS.avatarX,
        avatarY: raw.avatarY ?? DEFAULT_COORDS.avatarY,
        avatarSize: raw.avatarSize ?? DEFAULT_COORDS.avatarSize,
        nameX: raw.nameX ?? DEFAULT_COORDS.nameX,
        nameY: raw.nameY ?? DEFAULT_COORDS.nameY,
        nameSize: raw.nameSize ?? DEFAULT_COORDS.nameSize,
        nameColor: raw.nameColor ?? DEFAULT_COORDS.nameColor,
        nameColorMode: raw.nameColorMode ?? "solid",
        nameGradientColors: raw.nameGradientColors ?? DEFAULT_COORDS.nameGradientColors,
        nameGradientAngle: raw.nameGradientAngle ?? DEFAULT_COORDS.nameGradientAngle,
        textOverlays: raw.textOverlays ?? [],
      };
      setForm(f); setCoords(c); setLocalBg(f.welcomeImageUrl);
      origForm.current = f; origCoords.current = c;
      setIsDirty(false);
    }
  }, [data]);

  const patch = (p: Partial<typeof form>) => { setForm(f => ({ ...f, ...p })); setIsDirty(true); };
  const patchCoords = useCallback((c: Coords) => { setCoords(c); setIsDirty(true); }, []);

  // Validation: must select channel when enabled
  const canSave = !form.welcomeEnabled || !!form.welcomeChannelId;

  const [uploadingBg, setUploadingBg] = useState(false);

  const handleBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    e.target.value = "";
    setUploadingBg(true);
    try {
      const buf = await file.arrayBuffer();
      const csrfToken = document.cookie.match(/csrf_token=([^;]+)/)?.[1] ?? "";
      const authHeader = `Bearer ${localStorage.getItem("auth_token") ?? ""}`;
      const res = await fetch(`/api/guilds/${guildId}/welcome-image-upload`, {
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
          "X-CSRF-Token": csrfToken,
          Authorization: authHeader,
        },
        body: buf,
      });
      const json = await res.json();
      if (json.url) {
        setLocalBg(json.url);
        patch({ welcomeImageUrl: json.url, welcomeImageEnabled: true });
      } else {
        toast({ title: "❌ فشل رفع الصورة", description: json.message ?? "حاول مجدداً", variant: "destructive" });
      }
    } catch {
      toast({ title: "❌ خطأ في رفع الصورة", description: "حاول مجدداً", variant: "destructive" });
    }
    setUploadingBg(false);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setTestAvatarSrc(ev.target?.result as string);
    reader.readAsDataURL(file); e.target.value = "";
  };

  const handleSave = () => {
    if (!canSave) {
      toast({ title: "⚠️ يجب تحديد قناة", description: "اختر قناة ترحيب قبل الحفظ.", variant: "destructive" });
      return;
    }
    mutate.mutate(
      {
        ...form,
        welcomeChannelId: form.welcomeChannelId || null,
        welcomeImageCoords: coords as unknown as Record<string, unknown>,
      },
      {
        onSuccess: () => { toast({ title: "✅ Saved", description: "Welcome settings saved." }); setIsDirty(false); },
        onError: () => toast({ title: "❌ Error", description: "Failed to save, try again.", variant: "destructive" }),
      }
    );
  };

  const handleCancel = () => {
    if (origForm.current) {
      setForm(origForm.current); setCoords(origCoords.current);
      setLocalBg(origForm.current.welcomeImageUrl); setIsDirty(false);
    }
  };

  const allChannels = data?._guild?.channels ?? [];

  if (isLoading) return (
    <div className="p-6 space-y-6 page-enter">
      <div className="flex items-center gap-4 mb-4">
        <Skeleton className="w-12 h-12 rounded-2xl" />
        <div className="space-y-2"><Skeleton className="h-6 w-48" /><Skeleton className="h-4 w-64" /></div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    </div>
  );

  const VARS = [
    ["{user}", "منشن العضو"], ["{username}", "اسم العضو"],
    ["{membercount}", "العدد الكلي"], ["{server}", "اسم السيرفر"],
    ["{invitername}", "اسم الداعي"], ["{invites}", "عدد الدعوات"],
  ];

  return (
    <div className="p-6 space-y-6 page-enter max-w-5xl mx-auto">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center glow-violet shadow-lg animate-float">
            <PartyPopper className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">Welcome System</h1>
            <p className="text-white/50 text-sm mt-1">رحّب بأعضائك الجدد بلمسة احترافية ومميزة</p>
          </div>
        </div>

        {isDirty && (
          <div className="flex items-center gap-3 animate-scale-in">
            <Button variant="ghost" onClick={handleCancel} className="text-white/40 hover:text-white rounded-xl h-10 px-5">
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={mutate.isPending || !canSave}
              className={cn(
                "rounded-xl h-10 px-7 gap-2 shadow-[0_4px_15px_rgba(139,92,246,0.35)] active:scale-95 transition-all",
                canSave
                  ? "bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white"
                  : "bg-white/5 text-white/30 cursor-not-allowed"
              )}
            >
              <Save className="w-4 h-4" />
              Save Changes
            </Button>
          </div>
        )}
      </div>

      {/* Channel required warning */}
      {form.welcomeEnabled && !form.welcomeChannelId && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/25 animate-fade-in">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <p className="text-[13px] text-amber-300">يجب تحديد قناة ترحيب قبل تفعيل النظام أو الحفظ</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* ─── Left: Configuration ─── */}
        <div className="lg:col-span-5 space-y-5">

          {/* Enable switch + channel */}
          <Card className={cn(
            "rounded-2xl border transition-all duration-500 bg-white/[0.02]",
            form.welcomeEnabled ? "border-emerald-500/40 shadow-2xl shadow-emerald-500/5" : "border-white/[0.06]"
          )}>
            <CardHeader className="pb-4 pt-6 px-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-500",
                    form.welcomeEnabled ? "bg-emerald-500/20 text-emerald-400" : "bg-white/[0.05] text-white/30")}>
                    <Sparkles className={cn("w-5 h-5", form.welcomeEnabled && "animate-pulse")} />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold text-white">Enable Welcome</CardTitle>
                    <CardDescription className="text-white/40 text-[11px]">ترحيب تلقائي للأعضاء الجدد</CardDescription>
                  </div>
                </div>
                <Switch checked={form.welcomeEnabled} onCheckedChange={v => patch({ welcomeEnabled: v })} className="scale-110 data-[state=checked]:bg-emerald-500" />
              </div>
            </CardHeader>

            <div className={cn("px-6 pb-6 space-y-4 transition-all duration-500", !form.welcomeEnabled && "opacity-40 grayscale pointer-events-none")}>
              <Separator className="bg-white/5" />
              <div className="space-y-2">
                <Label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Welcome Channel *</Label>
                <ChannelSelect
                  value={form.welcomeChannelId}
                  onChange={v => patch({ welcomeChannelId: v })}
                  channels={allChannels}
                  noneLabel="— اختر قناة —"
                />
              </div>
            </div>
          </Card>

          {/* Message */}
          <Card className={cn("rounded-2xl border bg-white/[0.02] border-white/[0.06] transition-opacity duration-500", !form.welcomeEnabled && "opacity-40 pointer-events-none")}>
            <CardHeader className="pb-3 pt-5 px-6">
              <CardTitle className="text-base flex items-center gap-2 text-white">
                <Type className="w-4 h-4 text-violet-400" /> محتوى الرسالة
              </CardTitle>
              <CardDescription className="text-white/40 text-[11px]">استخدم المتغيرات لتخصيص رسالة الترحيب</CardDescription>
            </CardHeader>
            <CardContent className="px-6 pb-6 space-y-4">
              <div className="relative">
                <Textarea
                  placeholder="Hello {user}, welcome to our server! 🎉"
                  value={form.welcomeMessage}
                  onChange={e => patch({ welcomeMessage: e.target.value })}
                  rows={4}
                  className="bg-white/[0.03] border-white/[0.08] rounded-xl text-white/90 placeholder:text-white/20 focus:border-violet-500/50 resize-none p-4 text-[13px] leading-relaxed custom-scrollbar"
                  maxLength={2000}
                />
                <div className="absolute bottom-3 left-3 px-2 py-0.5 rounded-md bg-white/[0.05] text-[10px] text-white/30 font-mono">
                  {form.welcomeMessage.length}/2000
                </div>
              </div>

              <div className="bg-white/[0.03] rounded-xl border border-white/[0.06] p-4 space-y-2.5">
                <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">المتغيرات (اضغط للإضافة)</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {VARS.map(([v, d]) => (
                    <button key={v} type="button" onClick={() => patch({ welcomeMessage: form.welcomeMessage + v })}
                      className="flex flex-col items-start gap-0.5 p-2 rounded-lg hover:bg-white/[0.05] transition-all border border-transparent hover:border-white/[0.08]">
                      <code className="text-[11px] text-violet-400 font-mono">{v}</code>
                      <span className="text-[10px] text-white/35">{d}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-white/[0.03] border border-white/[0.06] rounded-xl hover:bg-white/[0.05] transition-all">
                <div>
                  <p className="text-sm font-semibold text-white">Card + Text Blend</p>
                  <p className="text-[11px] text-white/40">إرسالهما معاً في رسالة واحدة</p>
                </div>
                <Switch checked={form.mergeImageWithMessage} onCheckedChange={v => patch({ mergeImageWithMessage: v })} className="data-[state=checked]:bg-violet-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ─── Right: Visual Designer ─── */}
        <div className="lg:col-span-7 space-y-5">
          <Card className={cn("rounded-2xl border bg-white/[0.02] border-white/[0.06] overflow-visible transition-all duration-500", !form.welcomeEnabled && "opacity-40 pointer-events-none")}>
            <CardHeader className="px-6 pt-6 pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center">
                    <Layout className="w-5 h-5 text-violet-400" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold text-white">Card Designer</CardTitle>
                    <CardDescription className="text-white/40 text-[11px]">صمم بطاقة الترحيب المرئية</CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Label className="text-[11px] text-white/40">تفعيل الصورة</Label>
                  <Switch checked={form.welcomeImageEnabled} onCheckedChange={v => patch({ welcomeImageEnabled: v })} className="data-[state=checked]:bg-violet-500" />
                </div>
              </div>
            </CardHeader>

            <CardContent className="px-6 pb-6 space-y-6">
              {!form.welcomeImageEnabled ? (
                <div
                  className="w-full h-36 rounded-2xl border-2 border-dashed border-white/[0.08] bg-white/[0.02] flex flex-col items-center justify-center cursor-pointer hover:bg-white/[0.04] hover:border-violet-500/30 transition-all group"
                  onClick={() => patch({ welcomeImageEnabled: true })}
                >
                  <div className="p-3 rounded-full bg-white/[0.05] mb-2 group-hover:scale-110 transition-transform">
                    <Sparkles className="w-6 h-6 text-white/20 group-hover:text-violet-400" />
                  </div>
                  <span className="text-sm font-medium text-white/40 group-hover:text-white/60">Click to enable the welcome card</span>
                </div>
              ) : (
                <div className="space-y-6 animate-fade-in">

                  {/* Background */}
                  <div className="space-y-2.5">
                    <Label className="text-[10px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" /> صورة الخلفية (800 × 300)
                    </Label>
                    <input ref={bgFileRef} type="file" accept="image/*" className="hidden" onChange={handleBgUpload} />
                    {localBg ? (
                      <div className="relative group/bg rounded-2xl overflow-hidden aspect-[8/3] border border-white/10 shadow-2xl">
                        <img src={localBg} alt="bg" className="w-full h-full object-cover group-hover/bg:scale-105 transition-transform duration-700" />
                        {uploadingBg && (
                          <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                            <div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                          </div>
                        )}
                        {!uploadingBg && (
                          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm opacity-0 group-hover/bg:opacity-100 transition-all flex items-center justify-center gap-3">
                            <Button size="sm" variant="secondary" className="gap-2 rounded-xl h-9 px-4 bg-white text-black hover:bg-white/90" onClick={() => bgFileRef.current?.click()}>
                              <Upload className="w-3.5 h-3.5" /> Change
                            </Button>
                            <Button size="sm" variant="destructive" className="gap-2 rounded-xl h-9 px-4 bg-rose-600 hover:bg-rose-500" onClick={() => { setLocalBg(""); patch({ welcomeImageUrl: "" }); }}>
                              <Trash2 className="w-3.5 h-3.5" /> Remove
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <button
                        disabled={uploadingBg}
                        className="w-full aspect-[8/3] rounded-2xl border-2 border-dashed border-white/[0.08] bg-white/[0.02] flex flex-col items-center justify-center hover:border-violet-500/40 hover:bg-white/[0.04] transition-all group disabled:opacity-60 disabled:cursor-not-allowed"
                        onClick={() => bgFileRef.current?.click()}
                      >
                        {uploadingBg ? (
                          <div className="w-6 h-6 border-2 border-white/20 border-t-violet-400 rounded-full animate-spin mb-2" />
                        ) : (
                          <div className="p-3 rounded-full bg-white/[0.05] mb-2 group-hover:scale-110 transition-transform">
                            <Upload className="w-6 h-6 text-white/20 group-hover:text-violet-400" />
                          </div>
                        )}
                        <span className="text-sm font-medium text-white/40 group-hover:text-white/60">
                          {uploadingBg ? "جاري الرفع..." : "رفع صورة خلفية"}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Live Preview */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <Label className="text-[10px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" /> المعاينة المباشرة
                      </Label>
                      <div className="flex items-center gap-3">
                        <div
                          className="flex items-center gap-1.5 cursor-pointer px-2 py-1 rounded-lg hover:bg-white/5 transition-colors"
                          onClick={() => avatarFileRef.current?.click()}
                        >
                          <User className="w-3 h-3 text-white/40" />
                          <span className="text-[10px] text-white/40">تغيير الأفتار</span>
                          <input ref={avatarFileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                        </div>
                        <div className="w-px h-3 bg-white/10" />
                        <Input
                          value={testUsername}
                          onChange={e => setTestUsername(e.target.value)}
                          className="w-24 h-6 border-none bg-transparent text-[10px] p-0 text-right focus-visible:ring-0 text-violet-400"
                          placeholder="Test name..."
                        />
                      </div>
                    </div>

                    <WelcomePreview
                      bgSrc={localBg}
                      coords={coords}
                      testAvatarSrc={testAvatarSrc}
                      testUsername={testUsername}
                      activeOverlayId={activeOverlayId}
                      onCoordsChange={patchCoords}
                      onSelectOverlay={setActiveOverlayId}
                    />
                  </div>

                  {/* Controls grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">

                    {/* Avatar controls */}
                    <div className="space-y-3.5 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06]">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                          <User className="w-3.5 h-3.5 text-indigo-400" />
                        </div>
                        <p className="text-xs font-bold text-white uppercase tracking-wider">Avatar</p>
                      </div>
                      <CoordRow label="X" value={coords.avatarX} onChange={v => patchCoords({ ...coords, avatarX: v })} min={0} max={CW} />
                      <CoordRow label="Y" value={coords.avatarY} onChange={v => patchCoords({ ...coords, avatarY: v })} min={0} max={CH} />
                      <CoordRow label="Size" value={coords.avatarSize} onChange={v => patchCoords({ ...coords, avatarSize: v })} min={20} max={280} />
                    </div>

                    {/* Name controls */}
                    <div className="space-y-3.5 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06]">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-7 h-7 rounded-lg bg-pink-500/10 border border-pink-500/20 flex items-center justify-center">
                          <Type className="w-3.5 h-3.5 text-pink-400" />
                        </div>
                        <p className="text-xs font-bold text-white uppercase tracking-wider">Name</p>
                      </div>
                      <CoordRow label="X" value={coords.nameX} onChange={v => patchCoords({ ...coords, nameX: v })} min={0} max={CW} />
                      <CoordRow label="Y" value={coords.nameY} onChange={v => patchCoords({ ...coords, nameY: v })} min={0} max={CH} />
                      <CoordRow label="Size" value={coords.nameSize} onChange={v => patchCoords({ ...coords, nameSize: v })} min={8} max={100} />
                      <ColorControl
                        label="Color"
                        colorMode={coords.nameColorMode}
                        color={coords.nameColor}
                        gradientColors={coords.nameGradientColors}
                        gradientAngle={coords.nameGradientAngle}
                        onChange={(mode, c, gc, ga) => patchCoords({
                          ...coords,
                          nameColorMode: mode, nameColor: c,
                          nameGradientColors: gc, nameGradientAngle: ga,
                        })}
                      />
                    </div>
                  </div>

                  {/* Text Overlays */}
                  <Separator className="bg-white/5" />
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 px-1">
                      <Palette className="w-3.5 h-3.5 text-violet-400" />
                      <span className="text-[11px] font-bold text-white/60 uppercase tracking-wider">Text Overlays</span>
                    </div>
                    <TextOverlayPanel
                      overlays={coords.textOverlays}
                      activeId={activeOverlayId}
                      onChange={overlays => patchCoords({ ...coords, textOverlays: overlays })}
                      onSelectId={setActiveOverlayId}
                    />
                  </div>

                </div>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}
