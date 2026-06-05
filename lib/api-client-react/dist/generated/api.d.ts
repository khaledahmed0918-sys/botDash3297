import type { QueryKey, UseMutationOptions, UseMutationResult, UseQueryOptions, UseQueryResult } from '@tanstack/react-query';
import type { AuthToken, BanRecord, BotInfo, BotStats, Guild, GuildDetail, GuildSettings, GuildSettingsUpdate, GuildStats, HealthStatus, LoginInput, MemberRecord, ModLogEntry, PaginatedWarnings, SendMessageInput, SessionInfo, TopWarnedUser } from './api.schemas';
import { customFetch } from '../custom-fetch';
import type { ErrorType, BodyType } from '../custom-fetch';
type AwaitedInput<T> = PromiseLike<T> | T;
type Awaited<O> = O extends AwaitedInput<infer T> ? T : never;
type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];
export declare const getHealthCheckUrl: () => string;
/**
 * @summary Health check
 */
export declare const healthCheck: (options?: RequestInit) => Promise<HealthStatus>;
export declare const getHealthCheckQueryKey: () => readonly ["/api/healthz"];
export declare const getHealthCheckQueryOptions: <TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData> & {
    queryKey: QueryKey;
};
export type HealthCheckQueryResult = NonNullable<Awaited<ReturnType<typeof healthCheck>>>;
export type HealthCheckQueryError = ErrorType<unknown>;
/**
 * @summary Health check
 */
export declare function useHealthCheck<TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getLoginUrl: () => string;
/**
 * @summary Login with dashboard secret
 */
export declare const login: (loginInput: LoginInput, options?: RequestInit) => Promise<AuthToken>;
export declare const getLoginMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof login>>, TError, {
        data: BodyType<LoginInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof login>>, TError, {
    data: BodyType<LoginInput>;
}, TContext>;
export type LoginMutationResult = NonNullable<Awaited<ReturnType<typeof login>>>;
export type LoginMutationBody = BodyType<LoginInput>;
export type LoginMutationError = ErrorType<void>;
/**
* @summary Login with dashboard secret
*/
export declare const useLogin: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof login>>, TError, {
        data: BodyType<LoginInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof login>>, TError, {
    data: BodyType<LoginInput>;
}, TContext>;
export declare const getLogoutUrl: () => string;
/**
 * @summary Logout
 */
export declare const logout: (options?: RequestInit) => Promise<void>;
export declare const getLogoutMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof logout>>, TError, void, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof logout>>, TError, void, TContext>;
export type LogoutMutationResult = NonNullable<Awaited<ReturnType<typeof logout>>>;
export type LogoutMutationError = ErrorType<unknown>;
/**
* @summary Logout
*/
export declare const useLogout: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof logout>>, TError, void, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof logout>>, TError, void, TContext>;
export declare const getGetMeUrl: () => string;
/**
 * @summary Get current session
 */
export declare const getMe: (options?: RequestInit) => Promise<SessionInfo>;
export declare const getGetMeQueryKey: () => readonly ["/api/auth/me"];
export declare const getGetMeQueryOptions: <TData = Awaited<ReturnType<typeof getMe>>, TError = ErrorType<void>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getMe>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMe>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetMeQueryResult = NonNullable<Awaited<ReturnType<typeof getMe>>>;
export type GetMeQueryError = ErrorType<void>;
/**
 * @summary Get current session
 */
export declare function useGetMe<TData = Awaited<ReturnType<typeof getMe>>, TError = ErrorType<void>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getMe>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetBotInfoUrl: () => string;
/**
 * @summary Get bot information and status
 */
export declare const getBotInfo: (options?: RequestInit) => Promise<BotInfo>;
export declare const getGetBotInfoQueryKey: () => readonly ["/api/bot/info"];
export declare const getGetBotInfoQueryOptions: <TData = Awaited<ReturnType<typeof getBotInfo>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getBotInfo>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getBotInfo>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetBotInfoQueryResult = NonNullable<Awaited<ReturnType<typeof getBotInfo>>>;
export type GetBotInfoQueryError = ErrorType<unknown>;
/**
 * @summary Get bot information and status
 */
export declare function useGetBotInfo<TData = Awaited<ReturnType<typeof getBotInfo>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getBotInfo>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetBotStatsUrl: () => string;
/**
 * @summary Get bot statistics
 */
export declare const getBotStats: (options?: RequestInit) => Promise<BotStats>;
export declare const getGetBotStatsQueryKey: () => readonly ["/api/bot/stats"];
export declare const getGetBotStatsQueryOptions: <TData = Awaited<ReturnType<typeof getBotStats>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getBotStats>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getBotStats>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetBotStatsQueryResult = NonNullable<Awaited<ReturnType<typeof getBotStats>>>;
export type GetBotStatsQueryError = ErrorType<unknown>;
/**
 * @summary Get bot statistics
 */
export declare function useGetBotStats<TData = Awaited<ReturnType<typeof getBotStats>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getBotStats>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetGuildsUrl: () => string;
/**
 * @summary List all guilds the bot is in
 */
export declare const getGuilds: (options?: RequestInit) => Promise<Guild[]>;
export declare const getGetGuildsQueryKey: () => readonly ["/api/guilds"];
export declare const getGetGuildsQueryOptions: <TData = Awaited<ReturnType<typeof getGuilds>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getGuilds>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getGuilds>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetGuildsQueryResult = NonNullable<Awaited<ReturnType<typeof getGuilds>>>;
export type GetGuildsQueryError = ErrorType<unknown>;
/**
 * @summary List all guilds the bot is in
 */
export declare function useGetGuilds<TData = Awaited<ReturnType<typeof getGuilds>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getGuilds>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetGuildUrl: (guildId: string) => string;
/**
 * @summary Get a specific guild
 */
export declare const getGuild: (guildId: string, options?: RequestInit) => Promise<GuildDetail>;
export declare const getGetGuildQueryKey: (guildId: string) => readonly [`/api/guilds/${string}`];
export declare const getGetGuildQueryOptions: <TData = Awaited<ReturnType<typeof getGuild>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getGuild>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getGuild>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetGuildQueryResult = NonNullable<Awaited<ReturnType<typeof getGuild>>>;
export type GetGuildQueryError = ErrorType<unknown>;
/**
 * @summary Get a specific guild
 */
export declare function useGetGuild<TData = Awaited<ReturnType<typeof getGuild>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getGuild>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetGuildSettingsUrl: (guildId: string) => string;
/**
 * @summary Get guild settings
 */
export declare const getGuildSettings: (guildId: string, options?: RequestInit) => Promise<GuildSettings>;
export declare const getGetGuildSettingsQueryKey: (guildId: string) => readonly [`/api/guilds/${string}/settings`];
export declare const getGetGuildSettingsQueryOptions: <TData = Awaited<ReturnType<typeof getGuildSettings>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getGuildSettings>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getGuildSettings>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetGuildSettingsQueryResult = NonNullable<Awaited<ReturnType<typeof getGuildSettings>>>;
export type GetGuildSettingsQueryError = ErrorType<unknown>;
/**
 * @summary Get guild settings
 */
export declare function useGetGuildSettings<TData = Awaited<ReturnType<typeof getGuildSettings>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getGuildSettings>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getUpdateGuildSettingsUrl: (guildId: string) => string;
/**
 * @summary Update guild settings
 */
export declare const updateGuildSettings: (guildId: string, guildSettingsUpdate: GuildSettingsUpdate, options?: RequestInit) => Promise<GuildSettings>;
export declare const getUpdateGuildSettingsMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateGuildSettings>>, TError, {
        guildId: string;
        data: BodyType<GuildSettingsUpdate>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateGuildSettings>>, TError, {
    guildId: string;
    data: BodyType<GuildSettingsUpdate>;
}, TContext>;
export type UpdateGuildSettingsMutationResult = NonNullable<Awaited<ReturnType<typeof updateGuildSettings>>>;
export type UpdateGuildSettingsMutationBody = BodyType<GuildSettingsUpdate>;
export type UpdateGuildSettingsMutationError = ErrorType<unknown>;
/**
* @summary Update guild settings
*/
export declare const useUpdateGuildSettings: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateGuildSettings>>, TError, {
        guildId: string;
        data: BodyType<GuildSettingsUpdate>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof updateGuildSettings>>, TError, {
    guildId: string;
    data: BodyType<GuildSettingsUpdate>;
}, TContext>;
export declare const getListWarningsUrl: (guildId: string) => string;
/**
 * @summary Get all warnings in a guild
 */
export declare const listWarnings: (guildId: string, options?: RequestInit) => Promise<PaginatedWarnings>;
export declare const getListWarningsQueryKey: (guildId: string) => readonly [`/api/guilds/${string}/warnings`];
export declare const getListWarningsQueryOptions: <TData = Awaited<ReturnType<typeof listWarnings>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listWarnings>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listWarnings>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ListWarningsQueryResult = NonNullable<Awaited<ReturnType<typeof listWarnings>>>;
export type ListWarningsQueryError = ErrorType<unknown>;
/**
 * @summary Get all warnings in a guild
 */
export declare function useListWarnings<TData = Awaited<ReturnType<typeof listWarnings>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listWarnings>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getDeleteWarningUrl: (guildId: string, warnId: string) => string;
/**
 * @summary Delete a warning
 */
export declare const deleteWarning: (guildId: string, warnId: string, options?: RequestInit) => Promise<void>;
export declare const getDeleteWarningMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteWarning>>, TError, {
        guildId: string;
        warnId: string;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof deleteWarning>>, TError, {
    guildId: string;
    warnId: string;
}, TContext>;
export type DeleteWarningMutationResult = NonNullable<Awaited<ReturnType<typeof deleteWarning>>>;
export type DeleteWarningMutationError = ErrorType<unknown>;
/**
* @summary Delete a warning
*/
export declare const useDeleteWarning: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteWarning>>, TError, {
        guildId: string;
        warnId: string;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof deleteWarning>>, TError, {
    guildId: string;
    warnId: string;
}, TContext>;
export declare const getGetGuildBansUrl: (guildId: string) => string;
/**
 * @summary Get all bans in a guild
 */
export declare const getGuildBans: (guildId: string, options?: RequestInit) => Promise<BanRecord[]>;
export declare const getGetGuildBansQueryKey: (guildId: string) => readonly [`/api/guilds/${string}/bans`];
export declare const getGetGuildBansQueryOptions: <TData = Awaited<ReturnType<typeof getGuildBans>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getGuildBans>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getGuildBans>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetGuildBansQueryResult = NonNullable<Awaited<ReturnType<typeof getGuildBans>>>;
export type GetGuildBansQueryError = ErrorType<unknown>;
/**
 * @summary Get all bans in a guild
 */
export declare function useGetGuildBans<TData = Awaited<ReturnType<typeof getGuildBans>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getGuildBans>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetGuildMembersUrl: (guildId: string) => string;
/**
 * @summary Get guild members (from local data)
 */
export declare const getGuildMembers: (guildId: string, options?: RequestInit) => Promise<MemberRecord[]>;
export declare const getGetGuildMembersQueryKey: (guildId: string) => readonly [`/api/guilds/${string}/members`];
export declare const getGetGuildMembersQueryOptions: <TData = Awaited<ReturnType<typeof getGuildMembers>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getGuildMembers>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getGuildMembers>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetGuildMembersQueryResult = NonNullable<Awaited<ReturnType<typeof getGuildMembers>>>;
export type GetGuildMembersQueryError = ErrorType<unknown>;
/**
 * @summary Get guild members (from local data)
 */
export declare function useGetGuildMembers<TData = Awaited<ReturnType<typeof getGuildMembers>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getGuildMembers>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getListModLogsUrl: (guildId: string) => string;
/**
 * @summary Get moderation logs for a guild
 */
export declare const listModLogs: (guildId: string, options?: RequestInit) => Promise<ModLogEntry[]>;
export declare const getListModLogsQueryKey: (guildId: string) => readonly [`/api/guilds/${string}/mod-logs`];
export declare const getListModLogsQueryOptions: <TData = Awaited<ReturnType<typeof listModLogs>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listModLogs>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listModLogs>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ListModLogsQueryResult = NonNullable<Awaited<ReturnType<typeof listModLogs>>>;
export type ListModLogsQueryError = ErrorType<unknown>;
/**
 * @summary Get moderation logs for a guild
 */
export declare function useListModLogs<TData = Awaited<ReturnType<typeof listModLogs>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listModLogs>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getSendMessageUrl: (guildId: string) => string;
/**
 * @summary Send a message to a channel via bot
 */
export declare const sendMessage: (guildId: string, sendMessageInput: SendMessageInput, options?: RequestInit) => Promise<void>;
export declare const getSendMessageMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof sendMessage>>, TError, {
        guildId: string;
        data: BodyType<SendMessageInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof sendMessage>>, TError, {
    guildId: string;
    data: BodyType<SendMessageInput>;
}, TContext>;
export type SendMessageMutationResult = NonNullable<Awaited<ReturnType<typeof sendMessage>>>;
export type SendMessageMutationBody = BodyType<SendMessageInput>;
export type SendMessageMutationError = ErrorType<unknown>;
/**
* @summary Send a message to a channel via bot
*/
export declare const useSendMessage: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof sendMessage>>, TError, {
        guildId: string;
        data: BodyType<SendMessageInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof sendMessage>>, TError, {
    guildId: string;
    data: BodyType<SendMessageInput>;
}, TContext>;
export declare const getGetGuildStatsUrl: (guildId: string) => string;
/**
 * @summary Get guild statistics
 */
export declare const getGuildStats: (guildId: string, options?: RequestInit) => Promise<GuildStats>;
export declare const getGetGuildStatsQueryKey: (guildId: string) => readonly [`/api/guilds/${string}/stats`];
export declare const getGetGuildStatsQueryOptions: <TData = Awaited<ReturnType<typeof getGuildStats>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getGuildStats>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getGuildStats>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetGuildStatsQueryResult = NonNullable<Awaited<ReturnType<typeof getGuildStats>>>;
export type GetGuildStatsQueryError = ErrorType<unknown>;
/**
 * @summary Get guild statistics
 */
export declare function useGetGuildStats<TData = Awaited<ReturnType<typeof getGuildStats>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getGuildStats>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetTopWarnedUrl: (guildId: string) => string;
/**
 * @summary Get top warned users in a guild
 */
export declare const getTopWarned: (guildId: string, options?: RequestInit) => Promise<TopWarnedUser[]>;
export declare const getGetTopWarnedQueryKey: (guildId: string) => readonly [`/api/guilds/${string}/top-warns`];
export declare const getGetTopWarnedQueryOptions: <TData = Awaited<ReturnType<typeof getTopWarned>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getTopWarned>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getTopWarned>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetTopWarnedQueryResult = NonNullable<Awaited<ReturnType<typeof getTopWarned>>>;
export type GetTopWarnedQueryError = ErrorType<unknown>;
/**
 * @summary Get top warned users in a guild
 */
export declare function useGetTopWarned<TData = Awaited<ReturnType<typeof getTopWarned>>, TError = ErrorType<unknown>>(guildId: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getTopWarned>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export {};
//# sourceMappingURL=api.d.ts.map