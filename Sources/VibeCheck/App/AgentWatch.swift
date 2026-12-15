import Foundation

/// Agent runs seen from local logs: whether an agent is working (keep-awake trigger) and when a long run
/// has finished (opt-in notification). Pure logic; fed the agent summaries from `AgentUsageStore`.
struct AgentWatch {
    /// An agent counts as working while it wrote usage this recently. Longer than `AgentSummary.isWorking`
    /// (2 min) so a long tool call (a test run, a build) doesn't end the run halfway.
    static let quietGap: TimeInterval = 3 * 60
    /// Only runs at least this long get a "finished" notification.
    static let longRun: TimeInterval = 10 * 60

    static func isWorking(_ agent: AgentSummary, now: Date) -> Bool {
        agent.lastActive.map { now.timeIntervalSince($0) < quietGap } ?? false
    }

    static func anyWorking(_ agents: [AgentSummary], now: Date) -> Bool {
        agents.contains { isWorking($0, now: now) }
    }

    struct Finished: Equatable {
        var agent: AgentKind
        var duration: TimeInterval
    }

    /// When each running agent's current run started (its first write after a quiet gap).
    private var runStart: [AgentKind: Date] = [:]
    /// The last write seen per agent, to tell a new run from the same one.
    private var lastSeen: [AgentKind: Date] = [:]

    /// Call on every tick. Returns the long runs that just finished.
    mutating func update(_ agents: [AgentSummary], now: Date) -> [Finished] {
        var finished: [Finished] = []
        for agent in agents {
            let kind = agent.agent
            // No usage today (e.g. just after midnight): drop any open run without notifying.
            guard let last = agent.lastActive else { runStart[kind] = nil; lastSeen[kind] = nil; continue }
            if Self.isWorking(agent, now: now) {
                // A write after a quiet gap starts a new run; the first write we ever see starts one too.
                if runStart[kind] == nil || (lastSeen[kind].map { last.timeIntervalSince($0) >= Self.quietGap } ?? false) {
                    runStart[kind] = last
                }
                lastSeen[kind] = last
            } else if let start = runStart.removeValue(forKey: kind) {
                let duration = last.timeIntervalSince(start)
                if duration >= Self.longRun { finished.append(Finished(agent: kind, duration: duration)) }
            }
        }
        return finished
    }

    /// "Claude Code is done" / "It worked for 24 min."
    static func message(_ run: Finished) -> (title: String, body: String) {
        let minutes = Int((run.duration / 60).rounded())
        let length = minutes >= 60 ? String(localized: "\(String(minutes / 60)) h \(String(minutes % 60)) min") : String(localized: "\(String(minutes)) min")
        return (String(localized: "\(run.agent.title) is done"), String(localized: "It worked for \(length)."))
    }
}

/// Which agent limit windows trigger a token reset notification.
enum TokenResetScope: String, Codable, CaseIterable, Identifiable, Sendable {
    case all, sessionOnly, weeklyOnly

    var id: String { rawValue }

    var title: String {
        switch self {
        case .all: String(localized: "All limit resets")
        case .sessionOnly: String(localized: "Session (5-hour) resets only")
        case .weeklyOnly: String(localized: "Weekly & monthly resets only")
        }
    }

    nonisolated func matches(windowMinutes: Int) -> Bool {
        switch self {
        case .all: true
        case .sessionOnly: windowMinutes <= 1440
        case .weeklyOnly: windowMinutes > 1440
        }
    }
}

/// Watches AI agent limit windows (provider limits and local 5-hour estimates) and emits one notification
/// per agent reset cycle (or a configured number of minutes beforehand).
struct TokenResetWatch: Sendable {
    /// Reset timestamps from live CLIs can jitter by a few seconds between polls.
    static let resetTolerance: TimeInterval = 120
    /// Resets older than this (e.g. after long Mac sleep) are silently dropped instead of firing late.
    static let maxStaleAge: TimeInterval = 12 * 3600
    static let blockKey = "block:300"

    struct Config: Equatable, Sendable {
        var scope: TokenResetScope = .all
        var leadMinutes: Int = 0
        var minUsedPercent: Int = 1
    }

    struct ResetEvent: Equatable, Sendable {
        var agent: AgentKind
        var windowTitles: [String]
        var resetsAt: Date
        var leadMinutes: Int
        var isEstimate: Bool
    }

    private struct WindowID: Hashable, Sendable {
        let agent: AgentKind
        let key: String
    }

    private struct TrackedWindow: Sendable {
        let agent: AgentKind
        let key: String
        var title: String
        let windowMinutes: Int
        var resetsAt: Date
        var maxUsedPercent: Double
        let isEstimate: Bool
        var hadUsage: Bool
    }

    private var tracked: [WindowID: TrackedWindow] = [:]
    private var notified: [String: Date] = [:]

    /// Drops tracked windows for one agent (e.g. when switching Claude accounts).
    mutating func clear(agent: AgentKind) {
        tracked = tracked.filter { $0.key.agent != agent }
    }

    /// Call on each tick. Tracks active windows even while disabled so enabling it later doesn't miss
    /// ongoing windows or fire stale ones.
    mutating func update(_ agents: [AgentSummary], now: Date, config: Config = Config()) -> [ResetEvent] {
        var due: [TrackedWindow] = []
        let lead = max(0, config.leadMinutes)

        for summary in agents {
            let hasRealSession = summary.limits.contains { $0.windowMinutes == 300 }
            if hasRealSession {
                tracked.removeValue(forKey: WindowID(agent: summary.agent, key: Self.blockKey))
            }

            for limit in summary.limits where limit.resetsAt > now {
                let id = WindowID(agent: summary.agent, key: limit.key)
                let candidate = TrackedWindow(
                    agent: summary.agent,
                    key: limit.key,
                    title: limit.cardTitle,
                    windowMinutes: limit.windowMinutes,
                    resetsAt: limit.resetsAt,
                    maxUsedPercent: limit.usedPercent,
                    isEstimate: false,
                    hadUsage: limit.usedPercent > 0
                )
                ingest(candidate, id: id, now: now, config: config, leadMinutes: lead, due: &due)
            }

            if let block = summary.block, !hasRealSession, block.end > now {
                let id = WindowID(agent: summary.agent, key: Self.blockKey)
                let hasTokens = block.tokens.total > 0
                let candidate = TrackedWindow(
                    agent: summary.agent,
                    key: Self.blockKey,
                    title: String(localized: "5-hour window"),
                    windowMinutes: 300,
                    resetsAt: block.end,
                    maxUsedPercent: hasTokens ? 100 : 0,
                    isEstimate: true,
                    hadUsage: hasTokens
                )
                ingest(candidate, id: id, now: now, config: config, leadMinutes: lead, due: &due)
            }
        }

        var expiredIDs: [WindowID] = []
        for (id, window) in tracked {
            let fireAt = window.resetsAt.addingTimeInterval(-TimeInterval(lead * 60))
            if now >= window.resetsAt {
                expiredIDs.append(id)
            }
            if now >= fireAt {
                let key = Self.dedupeKey(agent: window.agent, key: window.key, resetsAt: window.resetsAt, leadMinutes: lead)
                if notified[key] == nil {
                    notified[key] = now
                    if Self.qualifies(window, config: config, now: now) {
                        due.append(window)
                    }
                }
            }
        }
        for id in expiredIDs {
            tracked.removeValue(forKey: id)
        }

        // Prune dedupe records older than 48 hours.
        notified = notified.filter { now.timeIntervalSince($0.value) <= 48 * 3600 }

        guard !due.isEmpty else { return [] }

        struct GroupKey: Hashable {
            let agent: AgentKind
            let bucket: Int
        }
        var grouped: [GroupKey: [TrackedWindow]] = [:]
        for window in due {
            let gKey = GroupKey(agent: window.agent, bucket: Self.resetBucket(for: window.resetsAt))
            grouped[gKey, default: []].append(window)
        }

        return grouped.map { key, windows in
            let ordered = windows.sorted {
                if $0.windowMinutes != $1.windowMinutes { return $0.windowMinutes < $1.windowMinutes }
                return $0.title.localizedStandardCompare($1.title) == .orderedAscending
            }
            var seenTitles = Set<String>()
            var titles: [String] = []
            for w in ordered where seenTitles.insert(w.title).inserted {
                titles.append(w.title)
            }
            let earliest = ordered.map(\.resetsAt).min() ?? Date()
            let allEstimate = ordered.allSatisfy(\.isEstimate)
            return ResetEvent(
                agent: key.agent,
                windowTitles: titles,
                resetsAt: earliest,
                leadMinutes: lead,
                isEstimate: allEstimate
            )
        }
        .sorted {
            if $0.resetsAt != $1.resetsAt { return $0.resetsAt < $1.resetsAt }
            return $0.agent.rawValue < $1.agent.rawValue
        }
    }

    private mutating func ingest(_ candidate: TrackedWindow,
                                 id: WindowID,
                                 now: Date,
                                 config: Config,
                                 leadMinutes: Int,
                                 due: inout [TrackedWindow]) {
        if var existing = tracked[id] {
            let diff = candidate.resetsAt.timeIntervalSince(existing.resetsAt)
            if abs(diff) <= Self.resetTolerance {
                existing.resetsAt = candidate.resetsAt
                existing.maxUsedPercent = max(existing.maxUsedPercent, candidate.maxUsedPercent)
                existing.title = candidate.title
                existing.hadUsage = existing.hadUsage || candidate.hadUsage
                tracked[id] = existing
                return
            }
            if diff > Self.resetTolerance {
                // Previous window rolled over to a new cycle before our tick crossed its reset timestamp.
                let key = Self.dedupeKey(agent: existing.agent, key: existing.key, resetsAt: existing.resetsAt, leadMinutes: leadMinutes)
                if notified[key] == nil {
                    notified[key] = now
                    if Self.qualifies(existing, config: config, now: now) {
                        due.append(existing)
                    }
                }
            }
        }
        tracked[id] = candidate
    }

    private static func resetBucket(for date: Date) -> Int {
        Int((date.timeIntervalSince1970 / resetTolerance).rounded())
    }

    private static func dedupeKey(agent: AgentKind, key: String, resetsAt: Date, leadMinutes: Int) -> String {
        "\(agent.rawValue)|\(key)|\(resetBucket(for: resetsAt))|\(leadMinutes)"
    }

    private static func qualifies(_ window: TrackedWindow, config: Config, now: Date) -> Bool {
        guard now.timeIntervalSince(window.resetsAt) <= maxStaleAge else { return false }
        guard config.scope.matches(windowMinutes: window.windowMinutes) else { return false }
        if window.isEstimate {
            return config.minUsedPercent == 0 || window.hadUsage
        }
        return window.maxUsedPercent >= Double(config.minUsedPercent)
    }

    /// Plain notification text for a reset event.
    static func message(_ event: ResetEvent) -> (title: String, body: String) {
        let when = event.resetsAt.formatted(date: .omitted, time: .shortened)
        let subject: String = switch event.windowTitles.count {
        case 0: String(localized: "Usage limit")
        case 1: event.windowTitles[0]
        case 2: String(localized: "\(event.windowTitles[0]) and \(event.windowTitles[1])")
        default: String(localized: "\(event.windowTitles[0]) and \(String(event.windowTitles.count - 1)) more limits")
        }
        let isPlural = event.windowTitles.count > 1

        if event.leadMinutes > 0 {
            let title = String(localized: "\(event.agent.title) tokens reset soon")
            let body = isPlural
                ? String(localized: "\(subject) reset in \(String(event.leadMinutes)) min (\(when)).")
                : String(localized: "\(subject) resets in \(String(event.leadMinutes)) min (\(when)).")
            return (title, body)
        }
        let title = String(localized: "\(event.agent.title) tokens reset")
        if event.isEstimate && event.windowTitles.count == 1 {
            return (title, String(localized: "Estimated 5-hour window has reset."))
        }
        let body = isPlural
            ? String(localized: "\(subject) have reset.")
            : String(localized: "\(subject) has reset.")
        return (title, body)
    }
}
