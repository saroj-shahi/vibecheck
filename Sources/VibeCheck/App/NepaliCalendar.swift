import Foundation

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
        let total = (year - NepaliCalendar.minYear) * 12 + (month - 1) + offset
        let maxTotal = (NepaliCalendar.maxYear - NepaliCalendar.minYear) * 12 + 11
        let clamped = min(max(total, 0), maxTotal)
        return BSDate(
            year: NepaliCalendar.minYear + clamped / 12,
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

    /// Compact menu bar label, e.g. `१४ मंसिर` or `14 Mangsir`.
    nonisolated func menuBarLabel(script: NepaliScript) -> String {
        let dayStr = NepaliCalendar.formatNumber(day, script: script)
        let monthStr = NepaliCalendar.monthName(month, script: script)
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

/// Pure, offline Bikram Sambat (BS) ⇄ Gregorian (AD) conversion engine covering BS 2000–2099 (1943–2043 AD).
enum NepaliCalendar {
    nonisolated static let minYear = 2000
    nonisolated static let maxYear = 2099

    /// Anchor: BS 2000 Baisakh 1 = AD 1943 April 14 (Gregorian).
    private nonisolated static let anchorADYear = 1943
    private nonisolated static let anchorADMonth = 4
    private nonisolated static let anchorADDay = 14

    /// Official Nepal Panchanga Nirnayak Samiti month lengths for BS 2000–2099 (12 months per year).
    /// Index 0 = BS 2000, index 99 = BS 2099.
    nonisolated static let monthDaysByYear: [[Int]] = [
        // 2000–2009
        [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31], // 2000 (366)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2001 (365)
        [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2002 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2003 (366)
        [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31], // 2004 (366)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2005 (365)
        [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2006 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2007 (366)
        [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 29, 31], // 2008 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2009 (365)
        // 2010–2019
        [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2010 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2011 (366)
        [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30], // 2012 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2013 (365)
        [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2014 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2015 (366)
        [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30], // 2016 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2017 (365)
        [31, 32, 31, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2018 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31], // 2019 (366)
        // 2020–2029
        [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30], // 2020 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2021 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2022 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31], // 2023 (366)
        [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30], // 2024 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2025 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2026 (366)
        [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31], // 2027 (366)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2028 (365)
        [31, 31, 32, 31, 32, 30, 30, 29, 30, 29, 30, 30], // 2029 (365)
        // 2030–2039
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2030 (366)
        [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31], // 2031 (366)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2032 (365)
        [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2033 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2034 (366)
        [30, 32, 31, 32, 31, 31, 29, 30, 30, 29, 29, 31], // 2035 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2036 (365)
        [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2037 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2038 (366)
        [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30], // 2039 (365)
        // 2040–2049
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2040 (365)
        [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2041 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2042 (366)
        [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30], // 2043 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2044 (365)
        [31, 32, 31, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2045 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2046 (366)
        [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30], // 2047 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2048 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2049 (365)
        // 2050–2059
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31], // 2050 (366)
        [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30], // 2051 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2052 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2053 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31], // 2054 (366)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2055 (365)
        [31, 31, 32, 31, 32, 30, 30, 29, 30, 29, 30, 30], // 2056 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2057 (366)
        [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31], // 2058 (366)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2059 (365)
        // 2060–2069
        [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2060 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2061 (366)
        [30, 32, 31, 32, 31, 31, 29, 30, 29, 30, 29, 31], // 2062 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2063 (365)
        [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2064 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2065 (366)
        [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 29, 31], // 2066 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2067 (365)
        [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2068 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2069 (366)
        // 2070–2079
        [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30], // 2070 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2071 (365)
        [31, 32, 31, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2072 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2073 (366)
        [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30], // 2074 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2075 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2076 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31], // 2077 (366)
        [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30], // 2078 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2079 (365)
        // 2080–2089
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2080 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31], // 2081 (366)
        [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30], // 2082 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2083 (365)
        [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30], // 2084 (365)
        [31, 32, 31, 32, 30, 31, 30, 30, 29, 30, 30, 30], // 2085 (366)
        [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31], // 2086 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2087 (365)
        [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2088 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2089 (366)
        // 2090–2099
        [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30], // 2090 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2091 (365)
        [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2092 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2093 (366)
        [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30], // 2094 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2095 (365)
        [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30], // 2096 (365)
        [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31], // 2097 (366)
        [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30], // 2098 (365)
        [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2099 (365)
    ]

    /// Precomputed cumulative day offsets from BS 2000-01-01 to the start of each BS year.
    private nonisolated static let yearStartDayOffsets: [Int] = {
        var offsets: [Int] = []
        offsets.reserveCapacity(monthDaysByYear.count + 1)
        var sum = 0
        for yearMonths in monthDaysByYear {
            offsets.append(sum)
            sum += yearMonths.reduce(0, +)
        }
        offsets.append(sum)
        return offsets
    }()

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
        guard year >= minYear, year <= maxYear, (1...12).contains(month) else { return 30 }
        return monthDaysByYear[year - minYear][month - 1]
    }

    /// Converts a Gregorian `Date` (in `calendar`'s local day) to `BSDate`, or `nil` if outside 2000–2099 BS.
    nonisolated static func from(adDate: Date, calendar: Calendar = .current) -> BSDate? {
        let comps = calendar.dateComponents([.year, .month, .day], from: adDate)
        guard let y = comps.year, let m = comps.month, let d = comps.day,
              let targetUTC = utcGregorian.date(from: DateComponents(year: y, month: m, day: d)) else {
            return nil
        }
        let totalDays = utcGregorian.dateComponents([.day], from: anchorUTCDate, to: targetUTC).day ?? -1
        let maxDays = yearStartDayOffsets[monthDaysByYear.count]
        guard totalDays >= 0, totalDays < maxDays else { return nil }

        // Binary search for the BS year.
        var lo = 0
        var hi = monthDaysByYear.count - 1
        while lo < hi {
            let mid = (lo + hi + 1) / 2
            if yearStartDayOffsets[mid] <= totalDays {
                lo = mid
            } else {
                hi = mid - 1
            }
        }
        let bsYear = minYear + lo
        var remaining = totalDays - yearStartDayOffsets[lo]
        let months = monthDaysByYear[lo]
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
        guard bs.year >= minYear, bs.year <= maxYear, (1...12).contains(bs.month) else { return nil }
        let months = monthDaysByYear[bs.year - minYear]
        let maxDay = months[bs.month - 1]
        guard bs.day >= 1, bs.day <= maxDay else { return nil }

        var offset = yearStartDayOffsets[bs.year - minYear]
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

// MARK: - Nepal Public Holidays & Festivals (Offline Dataset)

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

enum NepaliHolidays {
    /// Fixed solar Bikram Sambat holidays that fall on the same BS date every year.
    nonisolated static let fixedSolarHolidays: [NepaliHoliday] = [
        NepaliHoliday(bsMonth: 1, bsDay: 1, nameDevanagari: "नयाँ वर्ष", nameEnglish: "Nepali New Year"),
        NepaliHoliday(bsMonth: 1, bsDay: 11, nameDevanagari: "लोकतन्त्र दिवस", nameEnglish: "Loktantra Diwas", isPublicHoliday: false),
        NepaliHoliday(bsMonth: 1, bsDay: 18, nameDevanagari: "अन्तर्राष्ट्रिय श्रमिक दिवस", nameEnglish: "International Labour Day"),
        NepaliHoliday(bsMonth: 2, bsDay: 15, nameDevanagari: "गणतन्त्र दिवस", nameEnglish: "Republic Day"),
        NepaliHoliday(bsMonth: 6, bsDay: 3, nameDevanagari: "संविधान दिवस", nameEnglish: "Constitution Day"),
        NepaliHoliday(bsMonth: 9, bsDay: 27, nameDevanagari: "पृथ्वी जयन्ती", nameEnglish: "Prithvi Jayanti"),
        NepaliHoliday(bsMonth: 10, bsDay: 1, nameDevanagari: "माघे संक्रान्ति", nameEnglish: "Maghe Sankranti"),
        NepaliHoliday(bsMonth: 10, bsDay: 16, nameDevanagari: "शहीद दिवस", nameEnglish: "Martyrs' Day"),
        NepaliHoliday(bsMonth: 11, bsDay: 7, nameDevanagari: "प्रजातन्त्र दिवस", nameEnglish: "Democracy Day"),
        NepaliHoliday(bsMonth: 11, bsDay: 24, nameDevanagari: "अन्तर्राष्ट्रिय महिला दिवस", nameEnglish: "International Women's Day"),
    ]

    /// Year-specific lunar festivals & major Nepal holidays (BS 2081–2084).
    nonisolated static let yearlyHolidays: [NepaliHoliday] = [
        // MARK: BS 2081 (2024–2025)
        NepaliHoliday(bsYear: 2081, bsMonth: 1, bsDay: 4, nameDevanagari: "श्री राम नवमी", nameEnglish: "Ram Navami"),
        NepaliHoliday(bsYear: 2081, bsMonth: 2, bsDay: 10, nameDevanagari: "बुद्ध जयन्ती / उभौली पर्व", nameEnglish: "Buddha Jayanti / Ubhauli"),
        NepaliHoliday(bsYear: 2081, bsMonth: 5, bsDay: 3, nameDevanagari: "जनै पूर्णिमा / रक्षाबन्धन", nameEnglish: "Janai Purnima / Raksha Bandhan"),
        NepaliHoliday(bsYear: 2081, bsMonth: 5, bsDay: 4, nameDevanagari: "गाईजात्रा", nameEnglish: "Gai Jatra", noteDevanagari: "काठमाण्डौँ उपत्यका बिदा", noteEnglish: "Kathmandu Valley"),
        NepaliHoliday(bsYear: 2081, bsMonth: 5, bsDay: 10, nameDevanagari: "श्रीकृष्ण जन्माष्टमी", nameEnglish: "Krishna Janmashtami"),
        NepaliHoliday(bsYear: 2081, bsMonth: 5, bsDay: 21, nameDevanagari: "हरितालिका तीज", nameEnglish: "Haritalika Teej", noteDevanagari: "महिला बिदा", noteEnglish: "Women's Holiday"),
        NepaliHoliday(bsYear: 2081, bsMonth: 6, bsDay: 1, nameDevanagari: "इन्द्रजात्रा", nameEnglish: "Indra Jatra", noteDevanagari: "काठमाण्डौँ उपत्यका बिदा", noteEnglish: "Kathmandu Valley"),
        NepaliHoliday(bsYear: 2081, bsMonth: 6, bsDay: 17, nameDevanagari: "घटस्थापना", nameEnglish: "Ghatasthapana"),
        NepaliHoliday(bsYear: 2081, bsMonth: 6, bsDay: 24, nameDevanagari: "फूलपाती", nameEnglish: "Phulpati"),
        NepaliHoliday(bsYear: 2081, bsMonth: 6, bsDay: 25, nameDevanagari: "महाअष्टमी / महानवमी", nameEnglish: "Maha Ashtami / Nawami"),
        NepaliHoliday(bsYear: 2081, bsMonth: 6, bsDay: 26, nameDevanagari: "विजया दशमी", nameEnglish: "Bijaya Dashami"),
        NepaliHoliday(bsYear: 2081, bsMonth: 7, bsDay: 15, nameDevanagari: "लक्ष्मी पूजा", nameEnglish: "Laxmi Puja"),
        NepaliHoliday(bsYear: 2081, bsMonth: 7, bsDay: 17, nameDevanagari: "गोवर्धन पूजा / म्ह पूजा", nameEnglish: "Govardhan / Mha Puja"),
        NepaliHoliday(bsYear: 2081, bsMonth: 7, bsDay: 18, nameDevanagari: "भाइटीका", nameEnglish: "Bhai Tika"),
        NepaliHoliday(bsYear: 2081, bsMonth: 7, bsDay: 22, nameDevanagari: "छठ पर्व", nameEnglish: "Chhath Parba"),
        NepaliHoliday(bsYear: 2081, bsMonth: 8, bsDay: 30, nameDevanagari: "उधौली पर्व / योमरी पुन्ही", nameEnglish: "Udhauli / Yomari Punhi"),
        NepaliHoliday(bsYear: 2081, bsMonth: 9, bsDay: 10, nameDevanagari: "क्रिसमस डे", nameEnglish: "Christmas Day"),
        NepaliHoliday(bsYear: 2081, bsMonth: 9, bsDay: 15, nameDevanagari: "तमु ल्होसार", nameEnglish: "Tamu Lhosar"),
        NepaliHoliday(bsYear: 2081, bsMonth: 10, bsDay: 17, nameDevanagari: "सोनाम ल्होसार", nameEnglish: "Sonam Lhosar"),
        NepaliHoliday(bsYear: 2081, bsMonth: 10, bsDay: 21, nameDevanagari: "बसन्त पञ्चमी / सरस्वती पूजा", nameEnglish: "Basanta Panchami", isPublicHoliday: false),
        NepaliHoliday(bsYear: 2081, bsMonth: 11, bsDay: 14, nameDevanagari: "महाशिवरात्रि", nameEnglish: "Maha Shivaratri"),
        NepaliHoliday(bsYear: 2081, bsMonth: 11, bsDay: 16, nameDevanagari: "ग्याल्पो ल्होसार", nameEnglish: "Gyalpo Lhosar"),
        NepaliHoliday(bsYear: 2081, bsMonth: 11, bsDay: 29, nameDevanagari: "फागु पूर्णिमा (पहाड)", nameEnglish: "Fagu Purnima (Hill)"),
        NepaliHoliday(bsYear: 2081, bsMonth: 12, bsDay: 1, nameDevanagari: "फागु पूर्णिमा (तराई)", nameEnglish: "Fagu Purnima (Terai)"),
        NepaliHoliday(bsYear: 2081, bsMonth: 12, bsDay: 16, nameDevanagari: "घोडेजात्रा", nameEnglish: "Ghode Jatra", noteDevanagari: "काठमाण्डौँ उपत्यका बिदा", noteEnglish: "Kathmandu Valley"),
        NepaliHoliday(bsYear: 2081, bsMonth: 12, bsDay: 24, nameDevanagari: "श्री राम नवमी", nameEnglish: "Ram Navami"),

        // MARK: BS 2082 (2025–2026)
        NepaliHoliday(bsYear: 2082, bsMonth: 1, bsDay: 29, nameDevanagari: "बुद्ध जयन्ती / उभौली पर्व", nameEnglish: "Buddha Jayanti / Ubhauli"),
        NepaliHoliday(bsYear: 2082, bsMonth: 4, bsDay: 24, nameDevanagari: "जनै पूर्णिमा / रक्षाबन्धन", nameEnglish: "Janai Purnima / Raksha Bandhan"),
        NepaliHoliday(bsYear: 2082, bsMonth: 4, bsDay: 25, nameDevanagari: "गाईजात्रा", nameEnglish: "Gai Jatra", noteDevanagari: "काठमाण्डौँ उपत्यका बिदा", noteEnglish: "Kathmandu Valley"),
        NepaliHoliday(bsYear: 2082, bsMonth: 4, bsDay: 31, nameDevanagari: "श्रीकृष्ण जन्माष्टमी", nameEnglish: "Krishna Janmashtami"),
        NepaliHoliday(bsYear: 2082, bsMonth: 5, bsDay: 10, nameDevanagari: "हरितालिका तीज", nameEnglish: "Haritalika Teej", noteDevanagari: "महिला बिदा", noteEnglish: "Women's Holiday"),
        NepaliHoliday(bsYear: 2082, bsMonth: 5, bsDay: 21, nameDevanagari: "इन्द्रजात्रा", nameEnglish: "Indra Jatra", noteDevanagari: "काठमाण्डौँ उपत्यका बिदा", noteEnglish: "Kathmandu Valley"),
        NepaliHoliday(bsYear: 2082, bsMonth: 6, bsDay: 6, nameDevanagari: "घटस्थापना", nameEnglish: "Ghatasthapana"),
        NepaliHoliday(bsYear: 2082, bsMonth: 6, bsDay: 13, nameDevanagari: "फूलपाती", nameEnglish: "Phulpati"),
        NepaliHoliday(bsYear: 2082, bsMonth: 6, bsDay: 14, nameDevanagari: "महाअष्टमी", nameEnglish: "Maha Ashtami"),
        NepaliHoliday(bsYear: 2082, bsMonth: 6, bsDay: 15, nameDevanagari: "महानवमी", nameEnglish: "Maha Nawami"),
        NepaliHoliday(bsYear: 2082, bsMonth: 6, bsDay: 16, nameDevanagari: "विजया दशमी", nameEnglish: "Bijaya Dashami"),
        NepaliHoliday(bsYear: 2082, bsMonth: 7, bsDay: 3, nameDevanagari: "लक्ष्मी पूजा", nameEnglish: "Laxmi Puja"),
        NepaliHoliday(bsYear: 2082, bsMonth: 7, bsDay: 5, nameDevanagari: "गोवर्धन पूजा / म्ह पूजा", nameEnglish: "Govardhan / Mha Puja"),
        NepaliHoliday(bsYear: 2082, bsMonth: 7, bsDay: 6, nameDevanagari: "भाइटीका", nameEnglish: "Bhai Tika"),
        NepaliHoliday(bsYear: 2082, bsMonth: 7, bsDay: 10, nameDevanagari: "छठ पर्व", nameEnglish: "Chhath Parba"),
        NepaliHoliday(bsYear: 2082, bsMonth: 8, bsDay: 18, nameDevanagari: "उधौली पर्व / योमरी पुन्ही", nameEnglish: "Udhauli / Yomari Punhi"),
        NepaliHoliday(bsYear: 2082, bsMonth: 9, bsDay: 10, nameDevanagari: "क्रिसमस डे", nameEnglish: "Christmas Day"),
        NepaliHoliday(bsYear: 2082, bsMonth: 9, bsDay: 15, nameDevanagari: "तमु ल्होसार", nameEnglish: "Tamu Lhosar"),
        NepaliHoliday(bsYear: 2082, bsMonth: 10, bsDay: 5, nameDevanagari: "सोनाम ल्होसार", nameEnglish: "Sonam Lhosar"),
        NepaliHoliday(bsYear: 2082, bsMonth: 10, bsDay: 9, nameDevanagari: "बसन्त पञ्चमी / सरस्वती पूजा", nameEnglish: "Basanta Panchami", isPublicHoliday: false),
        NepaliHoliday(bsYear: 2082, bsMonth: 11, bsDay: 3, nameDevanagari: "महाशिवरात्रि", nameEnglish: "Maha Shivaratri"),
        NepaliHoliday(bsYear: 2082, bsMonth: 11, bsDay: 6, nameDevanagari: "ग्याल्पो ल्होसार", nameEnglish: "Gyalpo Lhosar"),
        NepaliHoliday(bsYear: 2082, bsMonth: 11, bsDay: 18, nameDevanagari: "फागु पूर्णिमा (पहाड)", nameEnglish: "Fagu Purnima (Hill)"),
        NepaliHoliday(bsYear: 2082, bsMonth: 11, bsDay: 19, nameDevanagari: "फागु पूर्णिमा (तराई)", nameEnglish: "Fagu Purnima (Terai)"),
        NepaliHoliday(bsYear: 2082, bsMonth: 12, bsDay: 4, nameDevanagari: "घोडेजात्रा", nameEnglish: "Ghode Jatra", noteDevanagari: "काठमाण्डौँ उपत्यका बिदा", noteEnglish: "Kathmandu Valley"),
        NepaliHoliday(bsYear: 2082, bsMonth: 12, bsDay: 13, nameDevanagari: "श्री राम नवमी", nameEnglish: "Ram Navami"),

        // MARK: BS 2083 (2026–2027)
        NepaliHoliday(bsYear: 2083, bsMonth: 1, bsDay: 18, nameDevanagari: "बुद्ध जयन्ती / उभौली पर्व", nameEnglish: "Buddha Jayanti / Ubhauli"),
        NepaliHoliday(bsYear: 2083, bsMonth: 5, bsDay: 12, nameDevanagari: "जनै पूर्णिमा / रक्षाबन्धन", nameEnglish: "Janai Purnima / Raksha Bandhan"),
        NepaliHoliday(bsYear: 2083, bsMonth: 5, bsDay: 13, nameDevanagari: "गाईजात्रा", nameEnglish: "Gai Jatra", noteDevanagari: "काठमाण्डौँ उपत्यका बिदा", noteEnglish: "Kathmandu Valley"),
        NepaliHoliday(bsYear: 2083, bsMonth: 5, bsDay: 19, nameDevanagari: "श्रीकृष्ण जन्माष्टमी", nameEnglish: "Krishna Janmashtami"),
        NepaliHoliday(bsYear: 2083, bsMonth: 5, bsDay: 29, nameDevanagari: "हरितालिका तीज", nameEnglish: "Haritalika Teej", noteDevanagari: "महिला बिदा", noteEnglish: "Women's Holiday"),
        NepaliHoliday(bsYear: 2083, bsMonth: 6, bsDay: 9, nameDevanagari: "इन्द्रजात्रा", nameEnglish: "Indra Jatra", noteDevanagari: "काठमाण्डौँ उपत्यका बिदा", noteEnglish: "Kathmandu Valley"),
        NepaliHoliday(bsYear: 2083, bsMonth: 6, bsDay: 25, nameDevanagari: "घटस्थापना", nameEnglish: "Ghatasthapana"),
        NepaliHoliday(bsYear: 2083, bsMonth: 6, bsDay: 31, nameDevanagari: "फूलपाती", nameEnglish: "Phulpati"),
        NepaliHoliday(bsYear: 2083, bsMonth: 7, bsDay: 1, nameDevanagari: "महाअष्टमी", nameEnglish: "Maha Ashtami"),
        NepaliHoliday(bsYear: 2083, bsMonth: 7, bsDay: 2, nameDevanagari: "महानवमी", nameEnglish: "Maha Nawami"),
        NepaliHoliday(bsYear: 2083, bsMonth: 7, bsDay: 3, nameDevanagari: "विजया दशमी", nameEnglish: "Bijaya Dashami"),
        NepaliHoliday(bsYear: 2083, bsMonth: 7, bsDay: 22, nameDevanagari: "लक्ष्मी पूजा", nameEnglish: "Laxmi Puja"),
        NepaliHoliday(bsYear: 2083, bsMonth: 7, bsDay: 24, nameDevanagari: "गोवर्धन पूजा / म्ह पूजा", nameEnglish: "Govardhan / Mha Puja"),
        NepaliHoliday(bsYear: 2083, bsMonth: 7, bsDay: 25, nameDevanagari: "भाइटीका", nameEnglish: "Bhai Tika"),
        NepaliHoliday(bsYear: 2083, bsMonth: 7, bsDay: 29, nameDevanagari: "छठ पर्व", nameEnglish: "Chhath Parba"),
        NepaliHoliday(bsYear: 2083, bsMonth: 9, bsDay: 8, nameDevanagari: "उधौली पर्व / योमरी पुन्ही", nameEnglish: "Udhauli / Yomari Punhi"),
        NepaliHoliday(bsYear: 2083, bsMonth: 9, bsDay: 10, nameDevanagari: "क्रिसमस डे", nameEnglish: "Christmas Day"),
        NepaliHoliday(bsYear: 2083, bsMonth: 9, bsDay: 15, nameDevanagari: "तमु ल्होसार", nameEnglish: "Tamu Lhosar"),
        NepaliHoliday(bsYear: 2083, bsMonth: 10, bsDay: 24, nameDevanagari: "सोनाम ल्होसार", nameEnglish: "Sonam Lhosar"),
        NepaliHoliday(bsYear: 2083, bsMonth: 10, bsDay: 28, nameDevanagari: "बसन्त पञ्चमी / सरस्वती पूजा", nameEnglish: "Basanta Panchami", isPublicHoliday: false),
        NepaliHoliday(bsYear: 2083, bsMonth: 11, bsDay: 22, nameDevanagari: "महाशिवरात्रि", nameEnglish: "Maha Shivaratri"),
        NepaliHoliday(bsYear: 2083, bsMonth: 11, bsDay: 24, nameDevanagari: "ग्याल्पो ल्होसार", nameEnglish: "Gyalpo Lhosar"),
        NepaliHoliday(bsYear: 2083, bsMonth: 12, bsDay: 8, nameDevanagari: "फागु पूर्णिमा (पहाड)", nameEnglish: "Fagu Purnima (Hill)"),
        NepaliHoliday(bsYear: 2083, bsMonth: 12, bsDay: 9, nameDevanagari: "फागु पूर्णिमा (तराई)", nameEnglish: "Fagu Purnima (Terai)"),
        NepaliHoliday(bsYear: 2083, bsMonth: 12, bsDay: 23, nameDevanagari: "घोडेजात्रा", nameEnglish: "Ghode Jatra", noteDevanagari: "काठमाण्डौँ उपत्यका बिदा", noteEnglish: "Kathmandu Valley"),

        // MARK: BS 2084 (2027–2028)
        NepaliHoliday(bsYear: 2084, bsMonth: 1, bsDay: 2, nameDevanagari: "श्री राम नवमी", nameEnglish: "Ram Navami"),
        NepaliHoliday(bsYear: 2084, bsMonth: 2, bsDay: 6, nameDevanagari: "बुद्ध जयन्ती / उभौली पर्व", nameEnglish: "Buddha Jayanti / Ubhauli"),
        NepaliHoliday(bsYear: 2084, bsMonth: 5, bsDay: 1, nameDevanagari: "जनै पूर्णिमा / रक्षाबन्धन", nameEnglish: "Janai Purnima / Raksha Bandhan"),
        NepaliHoliday(bsYear: 2084, bsMonth: 5, bsDay: 8, nameDevanagari: "श्रीकृष्ण जन्माष्टमी", nameEnglish: "Krishna Janmashtami"),
        NepaliHoliday(bsYear: 2084, bsMonth: 6, bsDay: 14, nameDevanagari: "घटस्थापना", nameEnglish: "Ghatasthapana"),
        NepaliHoliday(bsYear: 2084, bsMonth: 6, bsDay: 23, nameDevanagari: "विजया दशमी", nameEnglish: "Bijaya Dashami"),
        NepaliHoliday(bsYear: 2084, bsMonth: 7, bsDay: 14, nameDevanagari: "भाइटीका", nameEnglish: "Bhai Tika"),
        NepaliHoliday(bsYear: 2084, bsMonth: 9, bsDay: 10, nameDevanagari: "क्रिसमस डे", nameEnglish: "Christmas Day"),
        NepaliHoliday(bsYear: 2084, bsMonth: 9, bsDay: 15, nameDevanagari: "तमु ल्होसार", nameEnglish: "Tamu Lhosar"),
    ]

    nonisolated static func events(for bsDate: BSDate) -> [NepaliHoliday] {
        var matches: [NepaliHoliday] = []
        for h in fixedSolarHolidays where h.bsMonth == bsDate.month && h.bsDay == bsDate.day {
            matches.append(h)
        }
        for h in yearlyHolidays where h.bsYear == bsDate.year && h.bsMonth == bsDate.month && h.bsDay == bsDate.day {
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
