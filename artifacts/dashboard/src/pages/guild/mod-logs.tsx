import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ScrollText, User, Shield, MessageSquare, Calendar, Activity, Paperclip, FileVideo, File } from "lucide-react";
import { useGuildQuery, ModLog } from "@/lib/guild-api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

function formatDate(ts: string) {
  try {
    return new Date(ts).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return ts;
  }
}

const TYPE_LABELS: Record<string, string> = {
  ban: "Ban", kick: "Kick", timeout: "Timeout",
  mute: "Mute", warn: "Warning", prison: "Prison",
};

const TYPE_BADGES: Record<string, string> = {
  ban:     "badge-red",
  kick:    "badge-amber",
  timeout: "badge-amber",
  mute:    "badge-violet",
  warn:    "badge-cyan",
  prison:  "badge-pink",
};

function isImage(url: string) {
  return /\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(url);
}
function isVideo(url: string) {
  return /\.(mp4|webm|mov|avi|mkv)(\?|$)/i.test(url);
}

function AttachmentPreview({ urls }: { urls: string[] }) {
  if (!urls || urls.length === 0) return null;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {urls.map((url, i) => {
        if (isImage(url)) {
          return (
            <a key={i} href={url} target="_blank" rel="noopener noreferrer" title={url}>
              <img
                src={url}
                alt={`attachment-${i + 1}`}
                className="h-12 w-12 rounded-lg object-cover border border-white/10 hover:border-violet-400/50 transition-all hover:scale-105"
                onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
              />
            </a>
          );
        }
        if (isVideo(url)) {
          return (
            <a key={i} href={url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/[0.04] border border-white/[0.08] hover:border-violet-400/40 text-white/50 hover:text-violet-300 text-[10px] transition-all">
              <FileVideo className="w-3 h-3 flex-shrink-0" />
              <span>فيديو {i + 1}</span>
            </a>
          );
        }
        return (
          <a key={i} href={url} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/[0.04] border border-white/[0.08] hover:border-violet-400/40 text-white/50 hover:text-violet-300 text-[10px] transition-all">
            <File className="w-3 h-3 flex-shrink-0" />
            <span>ملف {i + 1}</span>
          </a>
        );
      })}
    </div>
  );
}

export default function ModLogs({ guildId }: { guildId: string }) {
  const { data: logs, isLoading } = useGuildQuery<ModLog[]>(guildId, "mod-logs");

  if (isLoading) {
    return (
      <div className="p-6 space-y-6 page-enter">
        <div className="flex items-center gap-4 animate-fade-in-up">
          <Skeleton className="w-12 h-12 rounded-xl bg-white/[0.04] shimmer" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-48 rounded-lg bg-white/[0.04] shimmer" />
            <Skeleton className="h-4 w-32 rounded-lg bg-white/[0.04] shimmer" />
          </div>
        </div>
        <Skeleton className="h-[500px] w-full rounded-2xl bg-white/[0.04] border border-white/[0.06] shimmer" />
      </div>
    );
  }

  const list = logs ?? [];

  return (
    <div className="p-6 space-y-6 page-enter">
      <div className="flex items-center gap-4 animate-fade-in-up">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.3)] glow-violet">
          <ScrollText className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-black gradient-text">Moderation Logs</h1>
          <p className="text-white/60">يوجد {list.length} إجراء إشرافي مسجل</p>
        </div>
      </div>

      <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl overflow-hidden animate-fade-in-up delay-75 shadow-xl">
        <div className="overflow-x-auto custom-scrollbar">
          <Table className="data-table">
            <TableHeader className="bg-white/[0.03]">
              <TableRow className="border-white/[0.06] hover:bg-transparent">
                <TableHead className="text-left text-white/50 h-14 font-bold">
                  <div className="flex items-center gap-2"><Activity className="w-4 h-4" /> Type</div>
                </TableHead>
                <TableHead className="text-left text-white/50 h-14 font-bold">
                  <div className="flex items-center gap-2"><User className="w-4 h-4" /> Member</div>
                </TableHead>
                <TableHead className="text-left text-white/50 h-14 font-bold">
                  <div className="flex items-center gap-2"><Shield className="w-4 h-4" /> Moderator</div>
                </TableHead>
                <TableHead className="text-left text-white/50 h-14 font-bold">
                  <div className="flex items-center gap-2"><MessageSquare className="w-4 h-4" /> Reason & Evidence</div>
                </TableHead>
                <TableHead className="text-left text-white/50 h-14 font-bold">
                  <div className="flex items-center gap-2"><Calendar className="w-4 h-4" /> Date</div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="text-center py-24">
                    <div className="flex flex-col items-center opacity-15">
                      <ScrollText className="w-20 h-20 mb-4" />
                      <p className="text-2xl font-black">Moderation log is empty</p>
                      <p className="text-sm text-white/40">No actions have been recorded yet</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                list.map((log, idx) => (
                  <TableRow key={log.id ?? `${log.type}_${log.userId}_${idx}`} className="border-white/[0.06] hover:bg-white/[0.04] transition-colors group animate-fade-in-up" style={{ animationDelay: `${100 + idx * 25}ms` }}>
                    <TableCell>
                      <Badge variant="outline" className={`px-3 py-1 rounded-lg border-none font-bold text-xs ${TYPE_BADGES[log.type] ?? "bg-white/10 text-white/70"}`}>
                        {TYPE_LABELS[log.type] ?? log.type.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9 border border-white/5">
                          <AvatarImage src={`https://cdn.discordapp.com/embed/avatars/${parseInt(log.userId) % 5}.png`} />
                          <AvatarFallback><User className="text-white/20" /></AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-bold text-white/90">{log.username || "Unknown"}</div>
                          <div className="text-[10px] text-white/30 font-mono">{log.userId}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-white/80 font-medium">
                        <div className="w-1.5 h-1.5 rounded-full bg-violet-500 shadow-[0_0_6px_rgba(139,92,246,0.6)]" />
                        {log.moderatorName || "Unknown"}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-md">
                      <div className="space-y-1">
                        <div className="text-white/60 text-sm leading-relaxed">
                          {log.reason || <span className="text-white/20 italic font-normal">No reason provided</span>}
                        </div>
                        {log.duration && (
                          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-400 text-[10px] font-bold border border-violet-500/20">
                            <Calendar className="w-3 h-3" />
                            Duration: {log.duration}
                          </div>
                        )}
                        {log.attachments && log.attachments.length > 0 && (
                          <div>
                            <div className="flex items-center gap-1 text-[10px] text-violet-400/60 mt-1">
                              <Paperclip className="w-3 h-3" />
                              <span>{log.attachments.length} دليل مرفق</span>
                            </div>
                            <AttachmentPreview urls={log.attachments} />
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="text-white/40 text-xs font-mono">{formatDate(log.timestamp)}</div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
