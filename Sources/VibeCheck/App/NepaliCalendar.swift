import Foundation
import Observation
import os

/// Script used to render Bikram Sambat dates, month headers, and Nepal holiday names.
enum NepaliScript: String, CaseIterable, Identifiable, Codable, Sendable {
    case devanagari
    case english

    var id: String { rawValue }

    var title: String {
        switch self {
        case .devanagari: "नेपाली (देवनागरी)"
        case .english: "English (Mangsir)"
        }
    }

    var shortBadge: String {
        switch self {
        case .devanagari: "ने"
        case .english: "EN"
        }
    }
}

/// A calendar date in the Bikram Sambat (BS) calendar.
struct BSDate: Equatable, Hashable, Comparable, Sendable {
    let year: Int
    /// 1 = Baisakh ... 12 = Chaitra
    let month: Int
    /// 1 ... daysInMonth(year:month:)
    let day: Int

    nonisolated static func < (lhs: BSDate, rhs: BSDate) -> Bool {
        if lhs.year != rhs.year { return lhs.year < rhs.year }
        if lhs.month != rhs.month { return lhs.month < rhs.month }
        return lhs.day < rhs.day
    }

    /// Returns the first day of the month shifted by `offset` months, clamped to the supported BS range.
    nonisolated func addingMonths(_ offset: Int) -> BSDate {
        let minY = NepaliCalendar.minYear
        let maxY = NepaliCalendar.maxYear
        let total = (year - minY) * 12 + (month - 1) + offset
        let maxTotal = (maxY - minY) * 12 + 11
        let clamped = min(max(total, 0), maxTotal)
        return BSDate(
            year: minY + clamped / 12,
            month: (clamped % 12) + 1,
            day: 1
        )
    }

    /// Clamps `day` into the valid range for this year & month.
    nonisolated var clamped: BSDate {
        let y = min(max(year, NepaliCalendar.minYear), NepaliCalendar.maxYear)
        let m = min(max(month, 1), 12)
        let maxD = NepaliCalendar.daysInMonth(year: y, month: m)
        let d = min(max(day, 1), maxD)
        return BSDate(year: y, month: m, day: d)
    }

    nonisolated func toADDate(calendar: Calendar = .current) -> Date? {
        NepaliCalendar.toADDate(self, calendar: calendar)
    }

    /// Compact menu bar label, e.g. `१४ मंसिर` / `14 Mangsir` or with year `१४ मंसिर २०८३` / `14 Mangsir 2083`.
    nonisolated func menuBarLabel(script: NepaliScript, includeYear: Bool = false) -> String {
        let dayStr = NepaliCalendar.formatNumber(day, script: script)
        let monthStr = NepaliCalendar.monthName(month, script: script)
        if includeYear {
            let yearStr = NepaliCalendar.formatNumber(year, script: script)
            return "\(dayStr) \(monthStr) \(yearStr)"
        }
        return "\(dayStr) \(monthStr)"
    }

    /// Month and year header, e.g. `मंसिर २०८३` or `Mangsir 2083`.
    nonisolated func monthYearTitle(script: NepaliScript) -> String {
        let monthStr = NepaliCalendar.monthName(month, script: script)
        let yearStr = NepaliCalendar.formatNumber(year, script: script)
        return "\(monthStr) \(yearStr)"
    }

    /// Full formatted date with weekday, e.g. `सोमबार, १४ मंसिर २०८३` or `Mon, 14 Mangsir 2083`.
    nonisolated func fullFormatted(adDate: Date? = nil, script: NepaliScript, calendar: Calendar = .current) -> String {
        let resolvedAD = adDate ?? toADDate(calendar: calendar)
        let weekdayPrefix: String
        if let resolvedAD {
            let weekday = calendar.component(.weekday, from: resolvedAD) // 1 = Sun ... 7 = Sat
            weekdayPrefix = "\(NepaliCalendar.weekdayFullName(weekday, script: script)), "
        } else {
            weekdayPrefix = ""
        }
        let dayStr = NepaliCalendar.formatNumber(day, script: script)
        let monthStr = NepaliCalendar.monthName(month, script: script)
        let yearStr = NepaliCalendar.formatNumber(year, script: script)
        return "\(weekdayPrefix)\(dayStr) \(monthStr) \(yearStr)"
    }
}

// MARK: - Nepal Public Holidays & Festivals Model

struct NepaliHoliday: Identifiable, Equatable, Sendable {
    let id: String
    /// `nil` for fixed solar BS dates that repeat every year; specific year for lunar festivals.
    let bsYear: Int?
    let bsMonth: Int
    let bsDay: Int
    let nameDevanagari: String
    let nameEnglish: String
    /// `true` for official public holidays (highlighted in red on the calendar grid).
    let isPublicHoliday: Bool
    let noteDevanagari: String?
    let noteEnglish: String?

    init(bsYear: Int? = nil,
         bsMonth: Int,
         bsDay: Int,
         nameDevanagari: String,
         nameEnglish: String,
         isPublicHoliday: Bool = true,
         noteDevanagari: String? = nil,
         noteEnglish: String? = nil) {
        self.id = "\(bsYear.map(String.init) ?? "fixed")-\(bsMonth)-\(bsDay)-\(nameEnglish)"
        self.bsYear = bsYear
        self.bsMonth = bsMonth
        self.bsDay = bsDay
        self.nameDevanagari = nameDevanagari
        self.nameEnglish = nameEnglish
        self.isPublicHoliday = isPublicHoliday
        self.noteDevanagari = noteDevanagari
        self.noteEnglish = noteEnglish
    }

    nonisolated func title(script: NepaliScript) -> String {
        script == .devanagari ? nameDevanagari : nameEnglish
    }

    nonisolated func note(script: NepaliScript) -> String? {
        script == .devanagari ? noteDevanagari : noteEnglish
    }
}

struct ResolvedNepaliHoliday: Identifiable, Equatable, Sendable {
    var id: String { "\(bsDate.year)-\(bsDate.month)-\(bsDate.day)-\(holiday.id)" }
    let bsDate: BSDate
    let adDate: Date
    let holiday: NepaliHoliday
}

// MARK: - Versioned Offline Dataset (Bundled JSON + Cached Panchanga Updates)

enum NepaliCalendarDatasetError: Error, Equatable {
    case tooLarge
    case invalidJSON
    case invalidYearRange
    case invalidMonthLengths
}

/// Validated, immutable Bikram Sambat calendar & holiday dataset loaded from `nepali-calendar.json`.
struct NepaliCalendarDataset: Equatable, Sendable {
    let version: Int
    let updatedAt: String
    /// Last BS year whose month lengths and lunar holidays have been finalized by Nepal Panchanga Nirnayak Samiti.
    let finalizedThroughYear: Int
    let minYear: Int
    let monthDaysByYear: [[Int]]
    let yearStartDayOffsets: [Int]
    let fixedHolidays: [NepaliHoliday]
    let yearlyHolidays: [NepaliHoliday]

    nonisolated var maxYear: Int { minYear + monthDaysByYear.count - 1 }

    nonisolated static let maxPayloadBytes = 256 * 1024

    private struct RawPayload: Decodable {
        let version: Int
        let updatedAt: String
        let finalizedThroughYear: Int
        let minYear: Int
        let monthDays: [String: [Int]]
        let fixedHolidays: [RawHoliday]
        let yearlyHolidays: [RawHoliday]
    }

    private struct RawHoliday: Decodable {
        let year: Int?
        let month: Int
        let day: Int
        let nameDevanagari: String
        let nameEnglish: String
        let isPublicHoliday: Bool?
        let noteDevanagari: String?
        let noteEnglish: String?

        nonisolated func toModel() -> NepaliHoliday? {
            guard (1...12).contains(month), (1...32).contains(day),
                  !nameDevanagari.isEmpty, !nameEnglish.isEmpty else { return nil }
            return NepaliHoliday(
                bsYear: year,
                bsMonth: month,
                bsDay: day,
                nameDevanagari: nameDevanagari,
                nameEnglish: nameEnglish,
                isPublicHoliday: isPublicHoliday ?? true,
                noteDevanagari: noteDevanagari,
                noteEnglish: noteEnglish
            )
        }
    }

    nonisolated static func decode(_ data: Data) throws -> NepaliCalendarDataset {
        guard data.count <= maxPayloadBytes else { throw NepaliCalendarDatasetError.tooLarge }
        let raw: RawPayload
        do {
            raw = try JSONDecoder().decode(RawPayload.self, from: data)
        } catch {
            throw NepaliCalendarDatasetError.invalidJSON
        }
        guard raw.version >= 1, raw.minYear == 2000, raw.monthDays.count >= 50 else {
            throw NepaliCalendarDatasetError.invalidYearRange
        }

        var rows: [[Int]] = []
        rows.reserveCapacity(raw.monthDays.count)
        var offsets: [Int] = []
        offsets.reserveCapacity(raw.monthDays.count + 1)
        var running = 0

        for idx in 0..<raw.monthDays.count {
            let year = raw.minYear + idx
            guard let months = raw.monthDays[String(year)], months.count == 12 else {
                throw NepaliCalendarDatasetError.invalidMonthLengths
            }
            for days in months {
                guard (28...32).contains(days) else { throw NepaliCalendarDatasetError.invalidMonthLengths }
            }
            let yearTotal = months.reduce(0, +)
            guard (364...367).contains(yearTotal) else { throw NepaliCalendarDatasetError.invalidMonthLengths }
            rows.append(months)
            offsets.append(running)
            running += yearTotal
        }
        offsets.append(running)

        return NepaliCalendarDataset(
            version: raw.version,
            updatedAt: raw.updatedAt,
            finalizedThroughYear: raw.finalizedThroughYear,
            minYear: raw.minYear,
            monthDaysByYear: rows,
            yearStartDayOffsets: offsets,
            fixedHolidays: raw.fixedHolidays.compactMap { $0.toModel() },
            yearlyHolidays: raw.yearlyHolidays.compactMap { $0.toModel() }
        )
    }

    /// True when `self` should replace `other` (newer schema/data version, higher finalized year, or newer date).
    nonisolated func isNewer(than other: NepaliCalendarDataset) -> Bool {
        if version != other.version { return version > other.version }
        if finalizedThroughYear != other.finalizedThroughYear { return finalizedThroughYear > other.finalizedThroughYear }
        return updatedAt > other.updatedAt
    }

    /// Safe minimal fallback if the resource bundle is ever unavailable.
    nonisolated static let emptyFallback = NepaliCalendarDataset(
        version: 0,
        updatedAt: "",
        finalizedThroughYear: 2000,
        minYear: 2000,
        monthDaysByYear: [[30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31]],
        yearStartDayOffsets: [0, 365],
        fixedHolidays: [],
        yearlyHolidays: []
    )
}

/// Thread-safe holder for the active `NepaliCalendarDataset` (bundled JSON, upgraded by any newer cached file).
enum NepaliCalendarStore {
    nonisolated static var defaultCacheURL: URL {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
            ?? FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support")
        return base.appendingPathComponent("VibeCheck/nepali-calendar.json")
    }

    private nonisolated static let lock = OSAllocatedUnfairLock<NepaliCalendarDataset>(uncheckedState: loadInitial())

    nonisolated static var current: NepaliCalendarDataset {
        lock.withLock { $0 }
    }

    nonisolated static func install(_ dataset: NepaliCalendarDataset) {
        lock.withLock { $0 = dataset }
    }

    nonisolated static func loadBundled() -> NepaliCalendarDataset? {
        // Check Bundle.main first and return immediately: in the built .app bundle, SwiftPM's
        // generated `Bundle.module` traps with fatalError because the .bundle isn't copied into Contents/.
        var candidates: [URL] = []
        if let url = Bundle.main.url(forResource: "nepali-calendar", withExtension: "json") { candidates.append(url) }
        if let res = Bundle.main.resourceURL { candidates.append(res.appendingPathComponent("nepali-calendar.json")) }
        candidates.append(Bundle.main.bundleURL.appendingPathComponent("Contents/Resources/nepali-calendar.json"))
        for url in candidates {
            if let data = try? Data(contentsOf: url), let parsed = try? NepaliCalendarDataset.decode(data) {
                return parsed
            }
        }
        // Inside a packaged .app, never touch `Bundle.module`: its generated accessor calls fatalError when the
        // SwiftPM resource bundle isn't next to the executable (crashed 1.13 when the calendar was opened).
        if Bundle.main.bundleURL.pathExtension == "app" {
            NSLog("VibeCheck: bundled Nepali calendar data not found or invalid; using fallback")
            return nil
        }
        #if SWIFT_PACKAGE
        if let url = Bundle.module.url(forResource: "nepali-calendar", withExtension: "json"),
           let data = try? Data(contentsOf: url),
           let parsed = try? NepaliCalendarDataset.decode(data) {
            return parsed
        }
        #endif
        return nil
    }

    private nonisolated static func loadInitial() -> NepaliCalendarDataset {
        let bundled = loadBundled() ?? .emptyFallback
        if let cachedData = try? Data(contentsOf: defaultCacheURL),
           let cached = try? NepaliCalendarDataset.decode(cachedData),
           cached.isNewer(than: bundled) {
            return cached
        }
        return bundled
    }
}

// MARK: - Throttled GitHub Panchanga Data Updater

enum NepaliCalendarUpdateState: Equatable {
    case idle
    case checking
    case upToDate
    case updated(finalizedThroughYear: Int)
    case failed(String)
}

/// Periodically (at most once every 7 days, opt-in with `checkForUpdates`) or on-demand fetches
/// updated official BS month lengths and Nepal holidays from `nepali-calendar.json` on GitHub.
/// Falls back seamlessly to the bundled offline JSON when offline.
@MainActor
@Observable
final class NepaliCalendarUpdater {
    static let shared = NepaliCalendarUpdater()

    private(set) var state: NepaliCalendarUpdateState = .idle
    /// Increments whenever a newer dataset is installed so SwiftUI calendar views re-render.
    private(set) var revision: Int = 0

    @ObservationIgnored var fetch: @Sendable (URLRequest) async throws -> (Data, Int) = { request in
        let (data, response) = try await URLSession.shared.data(for: request)
        return (data, (response as? HTTPURLResponse)?.statusCode ?? 0)
    }
    @ObservationIgnored var defaults: UserDefaults = .standard
    @ObservationIgnored var repository: String? = UpdateChecker.bundleRepository
    @ObservationIgnored var cacheURL: URL = NepaliCalendarStore.defaultCacheURL
    @ObservationIgnored var now: () -> Date = { Date() }
    @ObservationIgnored private var loop: Task<Void, Never>?

    static let lastCheckKey = "nepaliCalendarLastCheck"
    nonisolated static let interval: TimeInterval = 7 * 24 * 3600
    nonisolated static let firstCheckDelay: Duration = .seconds(90)

    var finalizedThroughYear: Int {
        _ = revision
        return NepaliCalendarStore.current.finalizedThroughYear
    }

    var updatedAt: String {
        _ = revision
        return NepaliCalendarStore.current.updatedAt
    }

    nonisolated static func rawDataURL(for repository: String) -> URL? {
        URL(string: "https://raw.githubusercontent.com/\(repository)/main/Sources/VibeCheck/Resources/nepali-calendar.json")
    }

    nonisolated static func shouldAutoCheck(nepaliEnabled: Bool, updatesEnabled: Bool, last: Date?, now: Date) -> Bool {
        guard nepaliEnabled && updatesEnabled else { return false }
        guard let last else { return true }
        return now.timeIntervalSince(last) >= interval
    }

    func start() {
        guard loop == nil else { return }
        loop = Task { [weak self] in
            try? await Task.sleep(for: Self.firstCheckDelay)
            while !Task.isCancelled {
                await self?.automaticCheckIfDue()
                try? await Task.sleep(for: .seconds(6 * 3600))
            }
        }
    }

    func automaticCheckIfDue() async {
        let last = defaults.object(forKey: Self.lastCheckKey) as? Date
        guard Self.shouldAutoCheck(
            nepaliEnabled: AppSettings.shared.clock.nepaliCalendarEnabled,
            updatesEnabled: AppSettings.shared.checkForUpdates,
            last: last,
            now: now()
        ) else { return }
        await check(automatic: true)
    }

    func check(automatic: Bool = false) async {
        guard state != .checking else { return }
        guard let repo = repository, let url = Self.rawDataURL(for: repo) else {
            if !automatic { state = .failed(String(localized: "No update repository configured.")) }
            return
        }
        state = .checking
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 15)
        request.setValue("VibeCheck", forHTTPHeaderField: "User-Agent")

        do {
            let (data, status) = try await fetch(request)
            defaults.set(now(), forKey: Self.lastCheckKey)
            guard status == 200 else {
                state = automatic ? .idle : .failed(String(localized: "Couldn't reach calendar data (HTTP \(status))."))
                return
            }
            let fetched = try NepaliCalendarDataset.decode(data)
            if fetched.isNewer(than: NepaliCalendarStore.current) {
                AtomicPrivateFile.write(data, to: cacheURL)
                NepaliCalendarStore.install(fetched)
                revision += 1
                state = .updated(finalizedThroughYear: fetched.finalizedThroughYear)
            } else {
                state = .upToDate
            }
        } catch {
            state = automatic ? .idle : .failed(String(localized: "Offline or calendar data unreadable."))
        }
    }
}

// MARK: - Bikram Sambat Conversion Engine

/// Pure, offline Bikram Sambat (BS) ⇄ Gregorian (AD) conversion engine backed by `NepaliCalendarStore`.
enum NepaliCalendar {
    nonisolated static var minYear: Int { NepaliCalendarStore.current.minYear }
    nonisolated static var maxYear: Int { NepaliCalendarStore.current.maxYear }

    /// Anchor: BS 2000 Baisakh 1 = AD 1943 April 14 (Gregorian).
    private nonisolated static let anchorADYear = 1943
    private nonisolated static let anchorADMonth = 4
    private nonisolated static let anchorADDay = 14

    /// Fixed Gregorian calendar in UTC for exact integer day-offset arithmetic without DST edge cases.
    private nonisolated static var utcGregorian: Calendar {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone(secondsFromGMT: 0)!
        return cal
    }

    private nonisolated static var anchorUTCDate: Date {
        utcGregorian.date(from: DateComponents(year: anchorADYear, month: anchorADMonth, day: anchorADDay))!
    }

    nonisolated static func daysInMonth(year: Int, month: Int) -> Int {
        let data = NepaliCalendarStore.current
        guard year >= data.minYear, year <= data.maxYear, (1...12).contains(month) else { return 30 }
        return data.monthDaysByYear[year - data.minYear][month - 1]
    }

    /// Converts a Gregorian `Date` (in `calendar`'s local day) to `BSDate`, or `nil` if outside supported range.
    nonisolated static func from(adDate: Date, calendar: Calendar = .current) -> BSDate? {
        let data = NepaliCalendarStore.current
        let comps = calendar.dateComponents([.year, .month, .day], from: adDate)
        guard let y = comps.year, let m = comps.month, let d = comps.day,
              let targetUTC = utcGregorian.date(from: DateComponents(year: y, month: m, day: d)) else {
            return nil
        }
        let totalDays = utcGregorian.dateComponents([.day], from: anchorUTCDate, to: targetUTC).day ?? -1
        let maxDays = data.yearStartDayOffsets[data.monthDaysByYear.count]
        guard totalDays >= 0, totalDays < maxDays else { return nil }

        // Binary search for the BS year.
        var lo = 0
        var hi = data.monthDaysByYear.count - 1
        while lo < hi {
            let mid = (lo + hi + 1) / 2
            if data.yearStartDayOffsets[mid] <= totalDays {
                lo = mid
            } else {
                hi = mid - 1
            }
        }
        let bsYear = data.minYear + lo
        var remaining = totalDays - data.yearStartDayOffsets[lo]
        let months = data.monthDaysByYear[lo]
        for (idx, count) in months.enumerated() {
            if remaining < count {
                return BSDate(year: bsYear, month: idx + 1, day: remaining + 1)
            }
            remaining -= count
        }
        return nil
    }

    /// Converts a `BSDate` to start-of-day Gregorian `Date` in `calendar`.
    nonisolated static func toADDate(_ bs: BSDate, calendar: Calendar = .current) -> Date? {
        let data = NepaliCalendarStore.current
        guard bs.year >= data.minYear, bs.year <= data.maxYear, (1...12).contains(bs.month) else { return nil }
        let months = data.monthDaysByYear[bs.year - data.minYear]
        let maxDay = months[bs.month - 1]
        guard bs.day >= 1, bs.day <= maxDay else { return nil }

        var offset = data.yearStartDayOffsets[bs.year - data.minYear]
        for m in 0..<(bs.month - 1) {
            offset += months[m]
        }
        offset += bs.day - 1

        guard let utcDate = utcGregorian.date(byAdding: .day, value: offset, to: anchorUTCDate) else { return nil }
        let comps = utcGregorian.dateComponents([.year, .month, .day], from: utcDate)
        return calendar.date(from: DateComponents(year: comps.year, month: comps.month, day: comps.day))
    }

    /// 1 = Sunday ... 7 = Saturday for the first day of the given BS month.
    nonisolated static func firstWeekdayOfMonth(year: Int, month: Int, calendar: Calendar = .current) -> Int {
        guard let firstAD = toADDate(BSDate(year: year, month: month, day: 1), calendar: calendar) else { return 1 }
        return calendar.component(.weekday, from: firstAD)
    }

    /// Gregorian month/year span for a BS month header, e.g. `Nov / Dec 2026` or `Dec 2026 / Jan 2027`.
    nonisolated static func adMonthRangeTitle(bsYear: Int, bsMonth: Int, calendar: Calendar = .current) -> String {
        let dayCount = daysInMonth(year: bsYear, month: bsMonth)
        guard let startAD = toADDate(BSDate(year: bsYear, month: bsMonth, day: 1), calendar: calendar),
              let endAD = toADDate(BSDate(year: bsYear, month: bsMonth, day: dayCount), calendar: calendar) else {
            return ""
        }
        let startYear = calendar.component(.year, from: startAD)
        let endYear = calendar.component(.year, from: endAD)
        let startMonth = startAD.formatted(.dateTime.month(.abbreviated))
        let endMonth = endAD.formatted(.dateTime.month(.abbreviated))
        if startYear == endYear {
            return "\(startMonth) / \(endMonth) \(startYear)"
        } else {
            return "\(startMonth) \(startYear) / \(endMonth) \(endYear)"
        }
    }

    /// BS month/year span for a Gregorian month header, e.g. `कार्तिक / मंसिर २०८३` or `Kartik / Mangsir 2083`.
    nonisolated static func bsMonthRangeTitle(for adMonth: Date, script: NepaliScript, calendar: Calendar = .current) -> String {
        guard let interval = calendar.dateInterval(of: .month, for: adMonth),
              let lastDay = calendar.date(byAdding: .day, value: -1, to: interval.end),
              let startBS = from(adDate: interval.start, calendar: calendar),
              let endBS = from(adDate: lastDay, calendar: calendar) else {
            return ""
        }
        let startM = monthName(startBS.month, script: script)
        let endM = monthName(endBS.month, script: script)
        if startBS.year == endBS.year {
            let y = formatNumber(startBS.year, script: script)
            return startBS.month == endBS.month ? "\(startM) \(y)" : "\(startM) / \(endM) \(y)"
        } else {
            let y1 = formatNumber(startBS.year, script: script)
            let y2 = formatNumber(endBS.year, script: script)
            return "\(startM) \(y1) / \(endM) \(y2)"
        }
    }

    // MARK: - Formatting & Names

    private nonisolated static let devanagariDigits: [Character] = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"]

    nonisolated static let devanagariMonths = [
        "बैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज",
        "कार्तिक", "मंसिर", "पुष", "माघ", "फागुन", "चैत"
    ]

    nonisolated static let englishMonths = [
        "Baisakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Ashwin",
        "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"
    ]

    nonisolated static let devanagariWeekdaysShort = ["आइत", "सोम", "मंगल", "बुध", "बिहि", "शुक्र", "शनि"]
    nonisolated static let englishWeekdaysShort = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

    nonisolated static let devanagariWeekdaysFull = [
        "आइतबार", "सोमबार", "मंगलबार", "बुधबार", "बिहिबार", "शुक्रबार", "शनिबार"
    ]
    nonisolated static let englishWeekdaysFull = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

    nonisolated static func toDevanagariDigits(_ value: Int) -> String {
        String(String(value).map { ch -> Character in
            if let digit = ch.wholeNumberValue, (0...9).contains(digit) {
                return devanagariDigits[digit]
            }
            return ch
        })
    }

    nonisolated static func formatNumber(_ value: Int, script: NepaliScript) -> String {
        script == .devanagari ? toDevanagariDigits(value) : String(value)
    }

    nonisolated static func monthName(_ month: Int, script: NepaliScript) -> String {
        let idx = min(max(month - 1, 0), 11)
        return script == .devanagari ? devanagariMonths[idx] : englishMonths[idx]
    }

    nonisolated static func weekdayShortNames(script: NepaliScript) -> [String] {
        script == .devanagari ? devanagariWeekdaysShort : englishWeekdaysShort
    }

    /// `weekday`: 1 = Sunday ... 7 = Saturday (matches `Calendar.component(.weekday, from:)`).
    nonisolated static func weekdayFullName(_ weekday: Int, script: NepaliScript) -> String {
        let idx = min(max(weekday - 1, 0), 6)
        return script == .devanagari ? devanagariWeekdaysFull[idx] : englishWeekdaysFull[idx]
    }
}

// MARK: - Nepal Public Holidays Lookup

enum NepaliHolidays {
    nonisolated static func events(for bsDate: BSDate) -> [NepaliHoliday] {
        let data = NepaliCalendarStore.current
        var matches: [NepaliHoliday] = []
        for h in data.fixedHolidays where h.bsMonth == bsDate.month && h.bsDay == bsDate.day {
            matches.append(h)
        }
        for h in data.yearlyHolidays where h.bsYear == bsDate.year && h.bsMonth == bsDate.month && h.bsDay == bsDate.day {
            matches.append(h)
        }
        return matches
    }

    nonisolated static func isPublicHoliday(_ bsDate: BSDate) -> Bool {
        events(for: bsDate).contains(where: \.isPublicHoliday)
    }

    /// All holidays/festivals in a given BS month, sorted chronologically.
    nonisolated static func eventsInMonth(year: Int, month: Int, calendar: Calendar = .current) -> [ResolvedNepaliHoliday] {
        let maxDay = NepaliCalendar.daysInMonth(year: year, month: month)
        var results: [ResolvedNepaliHoliday] = []
        for day in 1...maxDay {
            let bs = BSDate(year: year, month: month, day: day)
            let items = events(for: bs)
            guard !items.isEmpty, let ad = NepaliCalendar.toADDate(bs, calendar: calendar) else { continue }
            for item in items {
                results.append(ResolvedNepaliHoliday(bsDate: bs, adDate: ad, holiday: item))
            }
        }
        return results
    }

    /// Relative countdown text in Nepali or English (e.g. `आज`, `भोलि`, `५ दिन` / `Today`, `Tomorrow`, `in 5d`).
    nonisolated static func countdownLabel(from today: Date, to target: Date, script: NepaliScript, calendar: Calendar = .current) -> String {
        let startToday = calendar.startOfDay(for: today)
        let startTarget = calendar.startOfDay(for: target)
        let diff = calendar.dateComponents([.day], from: startToday, to: startTarget).day ?? 0
        if script == .devanagari {
            switch diff {
            case 0: return "आज"
            case 1: return "भोलि"
            case -1: return "हिजो"
            case 2...: return "\(NepaliCalendar.toDevanagariDigits(diff)) दिन"
            default: return "\(NepaliCalendar.toDevanagariDigits(-diff)) दिन अघि"
            }
        } else {
            switch diff {
            case 0: return "Today"
            case 1: return "Tomorrow"
            case -1: return "Yesterday"
            case 2...: return "in \(diff)d"
            default: return "\(-diff)d ago"
            }
        }
    }
}
