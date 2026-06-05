import { useState, useEffect, useRef } from "react";
import { ChevronDown, Plus, LogOut, Check, Loader2 } from "lucide-react";

interface Account {
  userId: string;
  username: string;
  discriminator: string;
  avatar: string | null;
  isActive: boolean;
}

function getAvatarUrl(userId: string, avatar: string | null): string {
  if (!avatar) return `https://cdn.discordapp.com/embed/avatars/${parseInt(userId) % 5}.png`;
  return `https://cdn.discordapp.com/avatars/${userId}/${avatar}.png`;
}

interface AccountSwitcherProps {
  currentUser: { userId: string; username: string; discriminator: string; avatar: string | null } | null;
  onLogout: () => void;
}

export function AccountSwitcher({ currentUser, onLogout }: AccountSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [switching, setSwitching] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchAccounts();
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const getCsrf = () =>
    document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/)?.[1] ?? "";

  const csrfHeaders = () => ({
    "Content-Type": "application/json",
    "X-CSRF-Token": getCsrf(),
  });

  const fetchAccounts = () => {
    fetch("/api/auth/accounts", { credentials: "include" })
      .then(r => r.json())
      .then(data => setAccounts(data.accounts ?? []))
      .catch(() => {});
  };

  const handleSwitch = async (userId: string) => {
    if (userId === currentUser?.userId) { setOpen(false); return; }
    setSwitching(userId);
    try {
      const res = await fetch("/api/auth/switch", {
        method: "POST",
        headers: csrfHeaders(),
        credentials: "include",
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        window.location.href = "/overview";
      }
    } finally {
      setSwitching(null);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: csrfHeaders(),
        credentials: "include",
      });
      onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  const handleLogoutAccount = async (userId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await fetch(`/api/auth/logout/${userId}`, {
      method: "POST",
      headers: csrfHeaders(),
      credentials: "include",
    });
    if (userId === currentUser?.userId) {
      onLogout();
    } else {
      fetchAccounts();
    }
  };

  if (!currentUser) return null;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-secondary/50 transition-colors"
      >
        <img
          src={getAvatarUrl(currentUser.userId, currentUser.avatar)}
          alt={currentUser.username}
          className="w-8 h-8 rounded-full ring-2 ring-primary/30"
        />
        <div className="flex-1 min-w-0 text-left hidden md:block">
          <p className="text-sm font-semibold text-foreground truncate">{currentUser.username}</p>
          {currentUser.discriminator !== "0" && (
            <p className="text-xs text-muted-foreground">#{currentUser.discriminator}</p>
          )}
        </div>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform hidden md:block ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute bottom-full left-0 right-0 mb-1 bg-card border border-border rounded-xl shadow-2xl overflow-hidden z-50 min-w-[200px]">
          {/* Active Account */}
          <div className="px-3 py-2 border-b border-border/50">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">الحساب النشط</p>
          </div>

          {/* All Accounts */}
          <div className="max-h-48 overflow-y-auto">
            {accounts.map(account => (
              <div
                key={account.userId}
                onClick={() => handleSwitch(account.userId)}
                className="flex items-center gap-2 px-3 py-2 hover:bg-secondary/50 cursor-pointer transition-colors group"
              >
                <img
                  src={getAvatarUrl(account.userId, account.avatar)}
                  alt={account.username}
                  className="w-8 h-8 rounded-full flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{account.username}</p>
                </div>
                <div className="flex items-center gap-1">
                  {switching === account.userId ? (
                    <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
                  ) : account.isActive ? (
                    <Check className="w-3.5 h-3.5 text-green-500" />
                  ) : null}
                  <button
                    onClick={(e) => handleLogoutAccount(account.userId, e)}
                    className="opacity-0 group-hover:opacity-100 p-0.5 text-muted-foreground hover:text-destructive transition-all"
                    title="تسجيل الخروج من هذا الحساب"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="border-t border-border/50 p-2 space-y-1">
            <button
              onClick={() => { window.location.href = "/api/auth/add-account"; }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:bg-secondary/50 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              إضافة حساب
            </button>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
            >
              {loggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
              تسجيل الخروج
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
