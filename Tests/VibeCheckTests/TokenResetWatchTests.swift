import Foundation
import Testing
@testable import VibeCheck

struct TokenResetWatchTests {
    private let t0 = Date(timeIntervalSince1970: 1_800_000_000)

    private func agent(_ kind: AgentKind,
                       limits: [RateWindow] = [],
                       block: UsageBlock? = nil) -> AgentSummary {
        var summary = AgentSummary(agent: kind)
        summary.limits = limits
        summary.block = block
        return summary
    }

    @Test func firesOnceWhenWindowResetsAndHandlesJitter() {
        var watch = TokenResetWatch()
        let reset = t0.addingTimeInterval(3600)
        let w1 = RateWindow(usedPercent: 45, windowMinutes: 300, resetsAt: reset)

        #expect(watch.update([agent(.claude, limits: [w1])], now: t0).isEmpty)

        // Small timestamp jitter within 120s must not trigger a false reset.
        let jittered = RateWindow(usedPercent: 60, windowMinutes: 300, resetsAt: reset.addingTimeInterval(40))
        #expect(watch.update([agent(.claude, limits: [jittered])], now: t0.addingTimeInterval(1800)).isEmpty)

        // Crossing reset time emits once.
        let events = watch.update([agent(.claude, limits: [jittered])], now: reset.addingTimeInterval(45))
        #expect(events.count == 1)
        #expect(events[0].agent == .claude)
        #expect(events[0].windowTitles == ["Current session"])
        #expect(events[0].leadMinutes == 0)
        #expect(!events[0].isEstimate)

        // Subsequent ticks do not re-fire for the same cycle.
        #expect(watch.update([agent(.claude, limits: [jittered])], now: reset.addingTimeInterval(120)).isEmpty)
    }

    @Test func leadTimeFiresBeforeResetAndDoesNotDoubleFireAtReset() {
        var watch = TokenResetWatch()
        let reset = t0.addingTimeInterval(1800)
        let window = RateWindow(usedPercent: 72, windowMinutes: 300, resetsAt: reset)
        let config = TokenResetWatch.Config(scope: .all, leadMinutes: 5, minUsedPercent: 1)

        #expect(watch.update([agent(.codex, limits: [window])], now: t0, config: config).isEmpty)
        #expect(watch.update([agent(.codex, limits: [window])], now: reset.addingTimeInterval(-360), config: config).isEmpty)

        let early = watch.update([agent(.codex, limits: [window])], now: reset.addingTimeInterval(-300), config: config)
        #expect(early.count == 1)
        #expect(early[0].leadMinutes == 5)
        #expect(early[0].agent == .codex)

        // Passing the actual reset time does not emit again.
        #expect(watch.update([agent(.codex, limits: [window])], now: reset.addingTimeInterval(10), config: config).isEmpty)
    }

    @Test func rolloverToNewCycleEmitsPreviousCycleOnce() {
        var watch = TokenResetWatch()
        let firstReset = t0.addingTimeInterval(600)
        let nextReset = firstReset.addingTimeInterval(5 * 3600)

        let first = RateWindow(usedPercent: 88, windowMinutes: 300, resetsAt: firstReset)
        #expect(watch.update([agent(.claude, limits: [first])], now: t0).isEmpty)

        // Live CLI already reports the new cycle before our tick reached firstReset.
        let second = RateWindow(usedPercent: 2, windowMinutes: 300, resetsAt: nextReset)
        let rolled = watch.update([agent(.claude, limits: [second])], now: firstReset.addingTimeInterval(15))
        #expect(rolled.count == 1)
        #expect(rolled[0].windowTitles == ["Current session"])

        // No duplicate if ticked again.
        #expect(watch.update([agent(.claude, limits: [second])], now: firstReset.addingTimeInterval(75)).isEmpty)
    }

    @Test func mergesSimultaneousResetsForSameAgent() {
        var watch = TokenResetWatch()
        let reset = t0.addingTimeInterval(3600)
        let limits = [
            RateWindow(usedPercent: 40, windowMinutes: 10080, resetsAt: reset),
            RateWindow(usedPercent: 20, windowMinutes: 10080, resetsAt: reset, name: "Weekly · Opus"),
            RateWindow(usedPercent: 30, windowMinutes: 10080, resetsAt: reset, name: "Weekly · Sonnet"),
        ]
        #expect(watch.update([agent(.claude, limits: limits)], now: t0).isEmpty)

        let events = watch.update([agent(.claude, limits: limits)], now: reset.addingTimeInterval(5))
        #expect(events.count == 1)
        #expect(events[0].windowTitles == ["Weekly · Opus", "Weekly · Sonnet", "Weekly limit"])
    }

    @Test func scopeAndMinUsageFiltersWork() {
        var watch = TokenResetWatch()
        let reset = t0.addingTimeInterval(3600)
        let session = RateWindow(usedPercent: 40, windowMinutes: 300, resetsAt: reset)
        let weekly = RateWindow(usedPercent: 85, windowMinutes: 10080, resetsAt: reset.addingTimeInterval(600))

        #expect(watch.update([agent(.claude, limits: [session, weekly])], now: t0).isEmpty)

        // Only weekly resets with >= 80% used should pass.
        let config = TokenResetWatch.Config(scope: .weeklyOnly, leadMinutes: 0, minUsedPercent: 80)
        let atSession = watch.update([agent(.claude, limits: [session, weekly])], now: reset.addingTimeInterval(5), config: config)
        #expect(atSession.isEmpty)

        let atWeekly = watch.update([agent(.claude, limits: [session, weekly])], now: reset.addingTimeInterval(605), config: config)
        #expect(atWeekly.count == 1)
        #expect(atWeekly[0].windowTitles == ["Weekly limit"])
    }

    @Test func localFiveHourEstimateFiresOnlyWithoutRealSessionLimit() {
        var watch = TokenResetWatch()
        let blockEnd = t0.addingTimeInterval(3600)
        let block = UsageBlock(start: t0.addingTimeInterval(-4 * 3600), end: blockEnd, tokens: TokenCounts(input: 1000))

        #expect(watch.update([agent(.claude, block: block)], now: t0).isEmpty)
        let est = watch.update([agent(.claude, block: block)], now: blockEnd.addingTimeInterval(10))
        #expect(est.count == 1)
        #expect(est[0].isEstimate)
        #expect(est[0].windowTitles == ["5-hour window"])

        // When a real 300-minute limit arrives, the estimate is dropped.
        var watch2 = TokenResetWatch()
        let real = RateWindow(usedPercent: 10, windowMinutes: 300, resetsAt: blockEnd.addingTimeInterval(1800))
        #expect(watch2.update([agent(.claude, block: block)], now: t0).isEmpty)
        #expect(watch2.update([agent(.claude, limits: [real], block: block)], now: t0.addingTimeInterval(60)).isEmpty)
        #expect(watch2.update([agent(.claude, limits: [real], block: block)], now: blockEnd.addingTimeInterval(10)).isEmpty)
    }

    @Test func dropsStaleAndClearedAccountWindows() {
        var watch = TokenResetWatch()
        let past = t0.addingTimeInterval(-60)
        let staleWindow = RateWindow(usedPercent: 90, windowMinutes: 300, resetsAt: past)
        // Already expired on first sight -> never fires.
        #expect(watch.update([agent(.claude, limits: [staleWindow])], now: t0).isEmpty)

        // Switching Claude account clears tracked windows so the new account doesn't trigger a false rollover.
        let firstReset = t0.addingTimeInterval(3600)
        let accountA = RateWindow(usedPercent: 50, windowMinutes: 300, resetsAt: firstReset)
        #expect(watch.update([agent(.claude, limits: [accountA])], now: t0).isEmpty)
        watch.clear(agent: .claude)
        let accountB = RateWindow(usedPercent: 10, windowMinutes: 300, resetsAt: firstReset.addingTimeInterval(7200))
        #expect(watch.update([agent(.claude, limits: [accountB])], now: t0.addingTimeInterval(60)).isEmpty)
    }

    @Test func messagesArePlainEnglish() {
        let reset = t0.addingTimeInterval(1800)
        let single = TokenResetWatch.message(.init(agent: .claude, windowTitles: ["Current session"], resetsAt: reset, leadMinutes: 0, isEstimate: false))
        #expect(single.title == "Claude Code tokens reset")
        #expect(single.body == "Current session has reset.")

        let dual = TokenResetWatch.message(.init(agent: .codex, windowTitles: ["Current session", "Weekly limit"], resetsAt: reset, leadMinutes: 0, isEstimate: false))
        #expect(dual.body == "Current session and Weekly limit have reset.")

        let multi = TokenResetWatch.message(.init(agent: .claude, windowTitles: ["A", "B", "C"], resetsAt: reset, leadMinutes: 0, isEstimate: false))
        #expect(multi.body == "A and 2 more limits have reset.")

        let estimate = TokenResetWatch.message(.init(agent: .antigravity, windowTitles: ["5-hour window"], resetsAt: reset, leadMinutes: 0, isEstimate: true))
        #expect(estimate.body == "Estimated 5-hour window has reset.")

        let soon = TokenResetWatch.message(.init(agent: .claude, windowTitles: ["Current session"], resetsAt: reset, leadMinutes: 5, isEstimate: false))
        #expect(soon.title == "Claude Code tokens reset soon")
        #expect(soon.body.hasPrefix("Current session resets in 5 min ("))
    }

    @Test @MainActor func appSettingsPersistsTokenResetOptionsAndBackupKeys() {
        let suite = "TokenResetWatchTests.\(UUID().uuidString)"
        let defaults = UserDefaults(suiteName: suite)!
        defer { defaults.removePersistentDomain(forName: suite) }

        let settings = AppSettings(defaults: defaults)
        #expect(settings.notifyTokenReset == false)
        #expect(settings.tokenResetScope == .all)
        #expect(settings.tokenResetLeadMinutes == 0)
        #expect(settings.tokenResetMinUsage == 1)
        #expect(!AgentUsageStore.isNeeded(AppSettings(defaults: UserDefaults(suiteName: "TokenResetWatchTests.off.\(UUID().uuidString)")!)) || AppSettings(defaults: defaults).isEnabled(.agents))

        settings.setEnabled(.agents, false)
        #expect(!AgentUsageStore.isNeeded(settings))
        settings.notifyTokenReset = true
        #expect(AgentUsageStore.isNeeded(settings))

        settings.tokenResetScope = .weeklyOnly
        settings.tokenResetLeadMinutes = 15
        settings.tokenResetMinUsage = 80

        let reloaded = AppSettings(defaults: defaults)
        #expect(reloaded.notifyTokenReset == true)
        #expect(reloaded.tokenResetScope == .weeklyOnly)
        #expect(reloaded.tokenResetLeadMinutes == 15)
        #expect(reloaded.tokenResetMinUsage == 80)

        for key in ["notifyTokenReset", "tokenResetScope", "tokenResetLeadMinutes", "tokenResetMinUsage"] {
            #expect(SettingsBackup.keys.contains(key))
        }

        let hits = SettingsSearchIndex.search("token reset")
        #expect(hits.contains { $0.id == "agents.tokenReset" && $0.section == .module(.agents) })
    }
}
