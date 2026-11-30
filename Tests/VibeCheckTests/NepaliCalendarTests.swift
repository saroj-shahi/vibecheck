import Foundation
import Testing
@testable import VibeCheck

struct NepaliCalendarTests {
    private var utcCalendar: Calendar {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone(secondsFromGMT: 0)!
        return cal
    }

    private func adDate(_ year: Int, _ month: Int, _ day: Int) -> Date {
        utcCalendar.date(from: DateComponents(year: year, month: month, day: day))!
    }

    @Test func knownBSAndADAnchorsMatchOfficialCalendar() {
        let pairs: [(BSDate, Date)] = [
            (BSDate(year: 2000, month: 1, day: 1), adDate(1943, 4, 14)),
            (BSDate(year: 2079, month: 1, day: 1), adDate(2022, 4, 14)),
            (BSDate(year: 2080, month: 1, day: 1), adDate(2023, 4, 14)),
            (BSDate(year: 2081, month: 1, day: 1), adDate(2024, 4, 13)),
            (BSDate(year: 2082, month: 1, day: 1), adDate(2025, 4, 14)),
            (BSDate(year: 2083, month: 1, day: 1), adDate(2026, 4, 14)),
            (BSDate(year: 2083, month: 6, day: 3), adDate(2026, 9, 19)),  // Constitution Day
            (BSDate(year: 2083, month: 6, day: 25), adDate(2026, 10, 11)), // Ghatasthapana
            (BSDate(year: 2083, month: 7, day: 22), adDate(2026, 11, 8)),  // Laxmi Puja
            (BSDate(year: 2083, month: 8, day: 14), adDate(2026, 11, 30)), // 14 Mangsir 2083
            (BSDate(year: 2083, month: 9, day: 10), adDate(2026, 12, 25)), // Christmas
            (BSDate(year: 2083, month: 10, day: 1), adDate(2027, 1, 15)),  // Maghe Sankranti
            (BSDate(year: 2084, month: 1, day: 1), adDate(2027, 4, 14)),
        ]

        for (bs, ad) in pairs {
            #expect(NepaliCalendar.from(adDate: ad, calendar: utcCalendar) == bs)
            #expect(NepaliCalendar.toADDate(bs, calendar: utcCalendar) == ad)
        }
    }

    @Test func roundTripEveryDayInBS2081Through2084() {
        let start = adDate(2024, 4, 13)
        for offset in 0..<1461 {
            let ad = utcCalendar.date(byAdding: .day, value: offset, to: start)!
            let bs = NepaliCalendar.from(adDate: ad, calendar: utcCalendar)
            #expect(bs != nil)
            if let bs {
                let back = NepaliCalendar.toADDate(bs, calendar: utcCalendar)
                #expect(back == ad)
            }
        }
    }

    @Test func outOfRangeDatesReturnNil() {
        #expect(NepaliCalendar.from(adDate: adDate(1940, 1, 1), calendar: utcCalendar) == nil)
        #expect(NepaliCalendar.from(adDate: adDate(2050, 1, 1), calendar: utcCalendar) == nil)
        #expect(NepaliCalendar.toADDate(BSDate(year: 1999, month: 1, day: 1), calendar: utcCalendar) == nil)
        #expect(NepaliCalendar.toADDate(BSDate(year: 2100, month: 1, day: 1), calendar: utcCalendar) == nil)
        #expect(NepaliCalendar.toADDate(BSDate(year: 2083, month: 8, day: 30), calendar: utcCalendar) == nil) // Mangsir 2083 has 29 days
    }

    @Test func devanagariAndEnglishFormatting() {
        let bs = BSDate(year: 2083, month: 8, day: 14)
        let ad = adDate(2026, 11, 30) // Monday

        #expect(NepaliCalendar.toDevanagariDigits(2083) == "२०८३")
        #expect(bs.menuBarLabel(script: .devanagari) == "१४ मंसिर")
        #expect(bs.menuBarLabel(script: .devanagari, includeYear: true) == "१४ मंसिर २०८३")
        #expect(bs.menuBarLabel(script: .english) == "14 Mangsir")
        #expect(bs.menuBarLabel(script: .english, includeYear: true) == "14 Mangsir 2083")
        #expect(bs.monthYearTitle(script: .devanagari) == "मंसिर २०८३")
        #expect(bs.monthYearTitle(script: .english) == "Mangsir 2083")
        #expect(bs.fullFormatted(adDate: ad, script: .devanagari, calendar: utcCalendar) == "सोमबार, १४ मंसिर २०८३")
        #expect(bs.fullFormatted(adDate: ad, script: .english, calendar: utcCalendar) == "Mon, 14 Mangsir 2083")

        let adRange = NepaliCalendar.adMonthRangeTitle(bsYear: 2083, bsMonth: 8, calendar: utcCalendar)
        #expect(adRange.contains("2026"))
        let crossYearRange = NepaliCalendar.adMonthRangeTitle(bsYear: 2083, bsMonth: 9, calendar: utcCalendar)
        #expect(crossYearRange.contains("2026") && crossYearRange.contains("2027"))
        let bsRange = NepaliCalendar.bsMonthRangeTitle(for: ad, script: .devanagari, calendar: utcCalendar)
        #expect(bsRange.contains("कार्तिक") && bsRange.contains("मंसिर") && bsRange.contains("२०८३"))

        let adWithYear = ClockFormatStyle(format: .dateTime, seconds: false, showYear: true).format(ad)
        #expect(adWithYear.contains("2026"))
    }

    @Test func monthNavigationClampsCleanly() {
        let start = BSDate(year: 2083, month: 12, day: 15)
        #expect(start.addingMonths(1) == BSDate(year: 2084, month: 1, day: 1))
        #expect(BSDate(year: 2083, month: 1, day: 10).addingMonths(-1) == BSDate(year: 2082, month: 12, day: 1))
        #expect(BSDate(year: 2000, month: 1, day: 1).addingMonths(-12) == BSDate(year: 2000, month: 1, day: 1))
        #expect(BSDate(year: 2099, month: 12, day: 1).addingMonths(12) == BSDate(year: 2099, month: 12, day: 1))
    }

    @Test func nepaliHolidaysAndCountdowns() {
        let newYear = BSDate(year: 2083, month: 1, day: 1)
        #expect(NepaliHolidays.isPublicHoliday(newYear))
        #expect(NepaliHolidays.events(for: newYear).contains { $0.nameEnglish == "Nepali New Year" })

        let kartik2083 = NepaliHolidays.eventsInMonth(year: 2083, month: 7, calendar: utcCalendar)
        #expect(kartik2083.contains { $0.holiday.nameEnglish == "Bijaya Dashami" })
        #expect(kartik2083.contains { $0.holiday.nameEnglish == "Bhai Tika" })

        let today = adDate(2026, 11, 30)
        #expect(NepaliHolidays.countdownLabel(from: today, to: today, script: .devanagari, calendar: utcCalendar) == "आज")
        #expect(NepaliHolidays.countdownLabel(from: today, to: today, script: .english, calendar: utcCalendar) == "Today")
        #expect(NepaliHolidays.countdownLabel(from: today, to: adDate(2026, 12, 5), script: .devanagari, calendar: utcCalendar) == "५ दिन")
        #expect(NepaliHolidays.countdownLabel(from: today, to: adDate(2026, 12, 5), script: .english, calendar: utcCalendar) == "in 5d")
    }

    @Test func settingsBackupIncludesNepaliCalendarKeys() {
        for key in [
            "clockShowYearInMenuBar",
            "clockNepaliCalendarEnabled",
            "clockNepaliCalendarDefaultView",
            "clockNepaliScript",
            "clockNepaliDateInMenuBar",
            "clockNepaliShowYearInMenuBar",
            "clockShowNepaliHolidays",
        ] {
            #expect(SettingsBackup.keys.contains(key))
        }
    }

    @Test func bundledDatasetLoadsAndValidates() throws {
        let bundled = try #require(NepaliCalendarStore.loadBundled())
        #expect(bundled.minYear == 2000)
        #expect(bundled.maxYear == 2099)
        #expect(bundled.finalizedThroughYear >= 2084)
        #expect(!bundled.fixedHolidays.isEmpty)
        #expect(!bundled.yearlyHolidays.isEmpty)

        // Reject corrupt / truncated / oversized payloads cleanly.
        #expect(throws: NepaliCalendarDatasetError.invalidJSON) {
            _ = try NepaliCalendarDataset.decode(Data("not json".utf8))
        }
        #expect(throws: NepaliCalendarDatasetError.tooLarge) {
            _ = try NepaliCalendarDataset.decode(Data(repeating: 0x20, count: NepaliCalendarDataset.maxPayloadBytes + 1))
        }
    }

    @MainActor
    @Test func updaterThrottleAndInjectedFetch() async throws {
        let t0 = adDate(2026, 11, 30)
        #expect(!NepaliCalendarUpdater.shouldAutoCheck(nepaliEnabled: false, updatesEnabled: true, last: nil, now: t0))
        #expect(!NepaliCalendarUpdater.shouldAutoCheck(nepaliEnabled: true, updatesEnabled: false, last: nil, now: t0))
        #expect(NepaliCalendarUpdater.shouldAutoCheck(nepaliEnabled: true, updatesEnabled: true, last: nil, now: t0))
        #expect(!NepaliCalendarUpdater.shouldAutoCheck(nepaliEnabled: true, updatesEnabled: true, last: t0.addingTimeInterval(-3600), now: t0))
        #expect(NepaliCalendarUpdater.shouldAutoCheck(nepaliEnabled: true, updatesEnabled: true, last: t0.addingTimeInterval(-8 * 24 * 3600), now: t0))

        // Exercise check() with injected fetch returning bundled JSON (same version -> .upToDate).
        let bundledURL = try #require(Bundle.module.url(forResource: "nepali-calendar", withExtension: "json"))
        let bundledData = try Data(contentsOf: bundledURL)
        let suiteName = "NepaliCalendarUpdaterTest-\(UUID().uuidString)"
        let testDefaults = try #require(UserDefaults(suiteName: suiteName))
        defer { testDefaults.removePersistentDomain(forName: suiteName) }

        let tempCache = FileManager.default.temporaryDirectory.appendingPathComponent("nepali-cal-test-\(UUID().uuidString).json")
        defer { try? FileManager.default.removeItem(at: tempCache) }

        let updater = NepaliCalendarUpdater.shared
        let origFetch = updater.fetch
        let origDefaults = updater.defaults
        let origRepo = updater.repository
        let origCache = updater.cacheURL
        defer {
            updater.fetch = origFetch
            updater.defaults = origDefaults
            updater.repository = origRepo
            updater.cacheURL = origCache
        }
        updater.fetch = { _ in (bundledData, 200) }
        updater.defaults = testDefaults
        updater.repository = "saroj-shahi/vibecheck"
        updater.cacheURL = tempCache

        await updater.check(automatic: false)
        #expect(updater.state == .upToDate)
    }
}
