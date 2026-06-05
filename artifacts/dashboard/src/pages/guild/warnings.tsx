import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Trash2, ShieldAlert, User, Calendar, MessageSquare, Shield, Paperclip, Image, FileVideo, File } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useGuildQuery, apiFetch, Warning } from "@/lib/guild-api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

function formatDate(ts: string) {
  try {
    return new Date(ts).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return ts;
  }
}

function isImage(url: string) {
  return /\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(url);
}
function isVideo(url: string) {
  return /\.(mp4|webm|mov|avi|mkv)(\?|$)/i.test(url);
}

function AttachmentPreview({ urls }: { urls: string[] }) {
  if (!urls || urls.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {urls.map((url, i) => {
        if (isImage(url)) {
          return (
            <a key={i} href={url} target="_blank" rel="noopener noreferrer" title={url}>
              <img
                src={url}
                alt={`attachment-${i + 1}`}
                className="h-14 w-14 rounded-lg object-cover border border-white/10 hover:border-violet-400/50 transition-all hover:scale-105"
                onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
              />
            </a>
          );
        }
        if (isVideo(url)) {
          return (
            <a key={i} href={url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] hover:border-violet-400/40 text-white/50 hover:text-violet-300 text-xs transition-all">
              <FileVideo className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="max-w-[80px] truncate">فيديو {i + 1}</span>
            </a>
          );
        }
        return (
          <a key={i} href={url} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] hover:border-violet-400/40 text-white/50 hover:text-violet-300 text-xs transition-all">
            <File className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="max-w-[80px] truncate">ملف {i + 1}</span>
          </a>
        );
      })}
    </div>
  );
}

export default function Warnings({ guildId }: { guildId: string }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: warnings, isLoading } = useGuildQuery<Warning[]>(guildId, "warnings");

  const deleteWarning = useMutation({
    mutationFn: (warnId: string) =>
      apiFetch(`/api/guilds/${guildId}/warnings/${warnId}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["guild-query", guildId, "warnings"] });
      toast({ title: "✅ Deleted", description: "تم حذف التحذير بنجاح." });
      setDeletingId(null);
    },
    onError: () => {
      toast({ title: "❌ Failed", description: "حدث خطأ أثناء الحذف.", variant: "destructive" });
      setDeletingId(null);
    },
  });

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
        <Skeleton className="h-[400px] w-full rounded-2xl bg-white/[0.04] border border-white/[0.06] shimmer" />
      </div>
    );
  }

  const list = warnings ?? [];
  const totalAttachments = list.reduce((n, w) => n + (w.attachments?.length ?? 0), 0);

  return (
    <div className="p-6 space-y-6 page-enter">
      <div className="flex items-center gap-4 animate-fade-in-up">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.3)] glow-amber">
          <ShieldAlert className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-black gradient-text">Warnings</h1>
          <p className="text-white/60">
            يوجد {list.length} تحذير مسجل في السيرفر
            {totalAttachments > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 text-violet-400/70">
                · <Paperclip className="w-3 h-3" /> {totalAttachments} دليل
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl overflow-hidden animate-fade-in-up delay-75 shadow-xl">
        <Table className="data-table">
          <TableHeader className="bg-white/[0.03]">
            <TableRow className="border-white/[0.06] hover:bg-transparent">
              <TableHead className="text-left text-white/50 h-12">
                <div className="flex items-center gap-2"><User className="w-4 h-4" /> Member</div>
              </TableHead>
              <TableHead className="text-left text-white/50 h-12">
                <div className="flex items-center gap-2"><Shield className="w-4 h-4" /> Moderator</div>
              </TableHead>
              <TableHead className="text-left text-white/50 h-12">
                <div className="flex items-center gap-2"><MessageSquare className="w-4 h-4" /> Reason & Evidence</div>
              </TableHead>
              <TableHead className="text-left text-white/50 h-12">
                <div className="flex items-center gap-2"><Calendar className="w-4 h-4" /> Date</div>
              </TableHead>
              <TableHead className="w-[80px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={5} className="text-center py-20">
                  <div className="flex flex-col items-center opacity-20 animate-pulse">
                    <ShieldAlert className="w-16 h-16 mb-4" />
                    <p className="text-xl font-bold">No warnings found</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              list.map((warning, idx) => (
                <TableRow key={warning.id} className="border-white/[0.06] hover:bg-white/[0.04] transition-colors group animate-fade-in-up" style={{ animationDelay: `${100 + idx * 30}ms` }}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9 border border-white/10 glow-violet/20">
                        <AvatarImage src={`https://cdn.discordapp.com/embed/avatars/${parseInt(warning.userId) % 5}.png`} />
                        <AvatarFallback><User /></AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-bold text-white/90">{warning.username || "Unknown"}</div>
                        <div className="text-xs text-white/30 font-mono">{warning.userId}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-white/80">
                      <span className="w-2 h-2 rounded-full bg-violet-500/50" />
                      {warning.moderatorName || "Unknown"}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <div>
                      <div className="text-white/60 bg-white/[0.03] px-3 py-1 rounded-lg border border-white/[0.05] truncate">
                        {warning.reason || "No reason provided"}
                      </div>
                      {warning.attachments && warning.attachments.length > 0 && (
                        <div className="mt-1.5">
                          <div className="flex items-center gap-1 text-[10px] text-violet-400/60 mb-1">
                            <Paperclip className="w-3 h-3" />
                            <span>{warning.attachments.length} دليل مرفق</span>
                          </div>
                          <AttachmentPreview urls={warning.attachments} />
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <div className="text-white/40 text-sm">{formatDate(warning.timestamp)}</div>
                  </TableCell>
                  <TableCell>
                    <AlertDialog
                      open={deletingId === warning.id}
                      onOpenChange={(open) => !open && setDeletingId(null)}
                    >
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeletingId(warning.id)}
                          className="text-white/20 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="bg-[#0b0c14] border-white/[0.1] rounded-2xl">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="text-xl font-bold text-white">Delete Warning?</AlertDialogTitle>
                          <AlertDialogDescription className="text-white/60">
                            سيتم حذف هذا التحذير نهائياً ولا يمكن التراجع عن هذا الإجراء.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter className="gap-2 mt-4">
                          <AlertDialogCancel className="bg-white/5 text-white/70 border-white/10 hover:bg-white/10 rounded-xl">Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteWarning.mutate(warning.id)}
                            className="bg-gradient-to-r from-red-600 to-rose-700 text-white hover:from-red-500 hover:to-rose-600 rounded-xl border-none"
                          >
                            {deleteWarning.isPending && deletingId === warning.id ? "Deleting..." : "Delete Warning"}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
