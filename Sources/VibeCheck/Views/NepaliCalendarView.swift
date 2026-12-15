import AppKit
import SwiftUI

/// Shared capsule `< | >` month-navigation control used by both BS and AD calendars.
struct CalendarNavPill: View {
    var onPrevious: (_ stepYears: Bool) -> Void
    var onNext: (_ stepYears: Bool) -> Void

    var body: some View {
        HStack(spacing: 0) {
            Button {
                onPrevious(NSEvent.modifierFlags.contains(.option))
            } label: {
                Image(systemName: "chevron.left")
                    .font(.system(size: 11, weight: .semibold))
                    .frame(width: 26, height: 24)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .help("Previous month (⌥-click for previous year)")

            Rectangle()
                .fill(.primary.opacity(0.14))
                .frame(width: 1, height: 12)

            Button {
                onNext(NSEvent.modifierFlags.contains(.option))
            } label: {
                Image(systemName: "chevron.right")
                    .font(.system(size: 11, weight: .semibold))
                    .frame(width: 26, height: 24)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .help("Next month (⌥-click for next year)")
        }
        .background(
            Capsule()
                .fill(.primary.opacity(0.06))
                .overlay(Capsule().strokeBorder(.primary.opacity(0.12), lineWidth: 0.75))
        )
    }
}

/// Shared calendar cell used by both BS and AD grids so both calendars have identical
/// typography, proportions, subtle grid framing, and faded overflow-day styling.
struct UnifiedCalendarCell: View {
    let primaryLabel: String
    var secondaryLabel: String? = nil
    let isCurrentMonth: Bool
    let isToday: Bool
    let isSelected: Bool
    let isHighlighted: Bool
    let isRedDay: Bool
    let isWeekendDimmed: Bool
    let dots: [Color]
    let tooltip: String
    let onTap: () -> Void

    var body: some View {
        Button(action: onTap) {
            VStack(spacing: 1) {
                Text(primaryLabel)
                    .font(.system(size: 15, weight: isToday || isSelected ? .semibold : .medium).monospacedDigit())
                    .foregroundStyle(primaryColor)
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
                    .frame(maxWidth: .infinity, alignment: .center)

                if secondaryLabel != nil || !dots.isEmpty {
                    HStack(spacing: 2) {
                        if let secondaryLabel {
                            Text(secondaryLabel)
                                .font(.system(size: 9, weight: .regular).monospacedDigit())
                                .foregroundStyle(secondaryColor)
                                .lineLimit(1)
                        }
                        Spacer(minLength: 0)
                        if !dots.isEmpty {
                            HStack(spacing: 2) {
                                ForEach(Array(dots.prefix(3).enumerated()), id: \.offset) { _, color in
                                    Circle()
                                        .fill(isToday ? Color.white.opacity(0.92) : color.opacity(isCurrentMonth ? 1 : 0.45))
                                        .frame(width: 4, height: 4)
                                }
                            }
                        }
                    }
                    .padding(.horizontal, 4)
                    .frame(height: 11)
                }
            }
            .padding(.vertical, 3)
            .frame(maxWidth: .infinity)
            .frame(height: 38)
            .background {
                if isToday {
                    RoundedRectangle(cornerRadius: 6, style: .continuous)
                        .fill(Color.accentColor)
                } else if isSelected {
                    RoundedRectangle(cornerRadius: 6, style: .continuous)
                        .fill(Color.accentColor.opacity(0.16))
                        .overlay(
                            RoundedRectangle(cornerRadius: 6, style: .continuous)
                                .strokeBorder(Color.accentColor.opacity(0.65), lineWidth: 1)
                        )
                } else if isHighlighted {
                    RoundedRectangle(cornerRadius: 6, style: .continuous)
                        .fill(Color.accentColor.opacity(0.11))
                } else {
                    RoundedRectangle(cornerRadius: 5, style: .continuous)
                        .strokeBorder(.primary.opacity(0.05), lineWidth: 0.5)
                }
            }
        }
        .buttonStyle(.plain)
        .help(tooltip)
        .accessibilityLabel(tooltip)
    }

    private var primaryColor: Color {
        if isToday { return .white }
        if !isCurrentMonth {
            return isRedDay ? Color.red.opacity(0.35) : Color.secondary.opacity(0.38)
        }
        if isSelected { return Color.accentColor }
        if isRedDay { return Color.red.opacity(0.92) }
        if isWeekendDimmed { return Color.secondary }
        return Color.primary
    }

    private var secondaryColor: Color {
        if isToday { return .white.opacity(0.85) }
        if !isCurrentMonth {
            return isRedDay ? Color.red.opacity(0.28) : Color.secondary.opacity(0.32)
        }
        if isRedDay { return Color.red.opacity(0.65) }
        return Color.secondary.opacity(0.75)
    }
}

/// Bikram Sambat month grid with AD sub-dates, faded adjacent-month dates,
/// Saturday & Nepal public holiday highlighting, Apple Calendar event dots, and day selection.
struct NepaliMonthCalendar: View {
    let today: Date
    let script: NepaliScript
    let showHolidays: Bool
    @Binding var selectedDate: Date?
    @Binding var viewedMonth: BSDate
    var eventDots: [Date: [Color]] = [:]
    var highlightedDays: Set<Date> = []
    var onMonthChange: ((Date) -> Void)? = nil
    var optionsMenu: (() -> AnyView)? = nil

    private let calendar = Calendar.current

    private var todayBS: BSDate {
        NepaliCalendar.from(adDate: today, calendar: calendar) ?? BSDate(year: 2083, month: 1, day: 1)
    }

    private var isViewingCurrentMonth: Bool {
        viewedMonth.year == todayBS.year && viewedMonth.month == todayBS.month
    }

    private struct GridCell: Identifiable {
        let id: Int
        let bsDate: BSDate
        let adDate: Date?
        let isCurrentMonth: Bool
        let isSaturday: Bool
    }

    private func buildCells() -> [GridCell] {
        let dayCount = NepaliCalendar.daysInMonth(year: viewedMonth.year, month: viewedMonth.month)
        let leading = NepaliCalendar.firstWeekdayOfMonth(year: viewedMonth.year, month: viewedMonth.month, calendar: calendar) - 1
        let totalCells = ((leading + dayCount + 6) / 7) * 7

        let prevMonth = viewedMonth.addingMonths(-1)
        let prevMonthDays = NepaliCalendar.daysInMonth(year: prevMonth.year, month: prevMonth.month)
        let nextMonth = viewedMonth.addingMonths(1)

        var cells: [GridCell] = []
        cells.reserveCapacity(totalCells)

        for index in 0..<totalCells {
            let dayOffset = index - leading + 1
            let isSaturday = (index % 7) == 6
            if dayOffset < 1 {
                let d = max(1, prevMonthDays + dayOffset)
                let bs = BSDate(year: prevMonth.year, month: prevMonth.month, day: d)
                cells.append(GridCell(id: index, bsDate: bs, adDate: NepaliCalendar.toADDate(bs, calendar: calendar), isCurrentMonth: false, isSaturday: isSaturday))
            } else if dayOffset > dayCount {
                let d = dayOffset - dayCount
                let bs = BSDate(year: nextMonth.year, month: nextMonth.month, day: d)
                cells.append(GridCell(id: index, bsDate: bs, adDate: NepaliCalendar.toADDate(bs, calendar: calendar), isCurrentMonth: false, isSaturday: isSaturday))
            } else {
                let bs = BSDate(year: viewedMonth.year, month: viewedMonth.month, day: dayOffset)
                cells.append(GridCell(id: index, bsDate: bs, adDate: NepaliCalendar.toADDate(bs, calendar: calendar), isCurrentMonth: true, isSaturday: isSaturday))
            }
        }
        return cells
    }

    var body: some View {
        let cells = buildCells()
        let todayStart = calendar.startOfDay(for: today)
        let selectedStart = selectedDate.map { calendar.startOfDay(for: $0) }
        let adRange = NepaliCalendar.adMonthRangeTitle(bsYear: viewedMonth.year, bsMonth: viewedMonth.month, calendar: calendar)
        let weekdays = NepaliCalendar.weekdayShortNames(script: script)

        VStack(spacing: 8) {
            // Header: Bold BS Month Year + AD Range on left, Today + capsule nav pill on right
            HStack(alignment: .center, spacing: 8) {
                Button {
                    jumpToToday()
                } label: {
                    VStack(alignment: .leading, spacing: 1) {
                        Text(viewedMonth.monthYearTitle(script: script))
                            .font(.system(size: 16, weight: .bold))
                        if !adRange.isEmpty {
                            Text(adRange)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }
                }
                .buttonStyle(.plain)
                .help(isViewingCurrentMonth && selectedDate == nil ? "Current Nepali month" : "Jump back to today")

                Spacer()

                if !isViewingCurrentMonth || selectedDate != nil {
                    Button(script == .devanagari ? "आज" : "Today") {
                        jumpToToday()
                    }
                    .font(.caption.weight(.medium))
                    .buttonStyle(.borderless)
                }

                CalendarNavPill(
                    onPrevious: { stepYears in viewedMonth = viewedMonth.addingMonths(stepYears ? -12 : -1) },
                    onNext: { stepYears in viewedMonth = viewedMonth.addingMonths(stepYears ? 12 : 1) }
                )
                if let optionsMenu {
                    optionsMenu()
                }
            }

            // 7-column Sun–Sat weekday headers (separate from day grid so ForEach IDs never collide)
            HStack(spacing: 2) {
                ForEach(Array(weekdays.enumerated()), id: \.offset) { idx, symbol in
                    Text(symbol)
                        .font(.system(size: 11, weight: .medium))
                        .foregroundStyle(idx == 6 ? Color.red.opacity(0.85) : .secondary)
                        .frame(maxWidth: .infinity)
                }
            }
            .padding(.bottom, 2)

            // 7-column Sun–Sat day grid
            let columns = Array(repeating: GridItem(.flexible(), spacing: 2), count: 7)
            LazyVGrid(columns: columns, spacing: 2) {
                ForEach(cells) { cell in
                    let dayStart = cell.adDate.map { calendar.startOfDay(for: $0) }
                    let isToday = dayStart == todayStart
                    let isSelected = selectedStart != nil && dayStart == selectedStart
                    let isHighlighted = dayStart.map { highlightedDays.contains($0) } ?? false
                    let holidays = showHolidays ? NepaliHolidays.events(for: cell.bsDate) : []
                    let isPublicHoliday = holidays.contains(where: \.isPublicHoliday)
                    let isRedDay = cell.isSaturday || isPublicHoliday
                    let adDayStr = cell.adDate.map { "\(calendar.component(.day, from: $0))" }

                    var cellDots: [Color] = []
                    let _ = {
                        if !holidays.isEmpty {
                            cellDots.append(isPublicHoliday ? .red : .orange)
                        }
                        if let dayStart, let evDots = eventDots[dayStart] {
                            cellDots.append(contentsOf: evDots)
                        }
                    }()

                    UnifiedCalendarCell(
                        primaryLabel: NepaliCalendar.formatNumber(cell.bsDate.day, script: script),
                        secondaryLabel: adDayStr,
                        isCurrentMonth: cell.isCurrentMonth,
                        isToday: isToday,
                        isSelected: isSelected,
                        isHighlighted: isHighlighted,
                        isRedDay: isRedDay,
                        isWeekendDimmed: false,
                        dots: cellDots,
                        tooltip: dayTooltip(bs: cell.bsDate, ad: cell.adDate, holidays: holidays)
                    ) {
                        guard let dayStart else { return }
                        if !cell.isCurrentMonth {
                            viewedMonth = BSDate(year: cell.bsDate.year, month: cell.bsDate.month, day: 1)
                            selectedDate = dayStart
                        } else {
                            selectedDate = (selectedStart == dayStart) ? nil : dayStart
                        }
                    }
                }
            }

            // Selected day summary strip
            if let selectedStart, let selectedBS = NepaliCalendar.from(adDate: selectedStart, calendar: calendar) {
                let dayHolidays = showHolidays ? NepaliHolidays.events(for: selectedBS) : []
                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 5) {
                        Text(selectedBS.fullFormatted(adDate: selectedStart, script: script, calendar: calendar))
                            .font(.caption.weight(.medium))
                            .lineLimit(1)
                        Text("·").foregroundStyle(.tertiary)
                        Text(selectedStart.formatted(.dateTime.day().month(.abbreviated).year()))
                            .font(.caption)
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                        Spacer()
                        Button {
                            selectedDate = nil
                        } label: {
                            Image(systemName: "xmark.circle.fill")
                                .font(.system(size: 11))
                                .foregroundStyle(.tertiary)
                        }
                        .buttonStyle(.plain)
                        .help("Clear selected day")
                    }
                    if let firstHoliday = dayHolidays.first {
                        HStack(spacing: 5) {
                            Circle()
                                .fill(firstHoliday.isPublicHoliday ? Color.red : Color.orange)
                                .frame(width: 5, height: 5)
                            Text(dayHolidays.map { $0.title(script: script) }.joined(separator: " · "))
                                .font(.caption2.weight(.medium))
                                .foregroundStyle(firstHoliday.isPublicHoliday ? Color.red : .secondary)
                                .lineLimit(1)
                        }
                    }
                }
                .padding(.top, 2)
            }
        }
        .onChange(of: viewedMonth) { _, next in
            if let ad = NepaliCalendar.toADDate(next, calendar: calendar) {
                onMonthChange?(ad)
            }
        }
    }

    private func jumpToToday() {
        viewedMonth = BSDate(year: todayBS.year, month: todayBS.month, day: 1)
        selectedDate = nil
    }

    private func dayTooltip(bs: BSDate, ad: Date?, holidays: [NepaliHoliday]) -> String {
        var parts = [bs.fullFormatted(adDate: ad, script: script, calendar: calendar)]
        if let ad {
            parts.append(ad.formatted(.dateTime.day().month(.abbreviated).year()))
        }
        if !holidays.isEmpty {
            parts.append(holidays.map { $0.title(script: script) }.joined(separator: ", "))
        }
        return parts.joined(separator: " · ")
    }
}

/// Compact Nepal holidays & festivals list for the currently viewed BS month (or selected day).
struct NepaliHolidaysListView: View {
    let items: [ResolvedNepaliHoliday]
    let today: Date
    let script: NepaliScript
    var onSelectDate: ((Date) -> Void)? = nil

    private let calendar = Calendar.current

    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            if items.isEmpty {
                Text(script == .devanagari ? "यस महिनामा कुनै प्रमुख चाडपर्व छैन।" : "No major holidays in this month.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            } else {
                ForEach(items) { item in
                    Button {
                        onSelectDate?(calendar.startOfDay(for: item.adDate))
                    } label: {
                        HStack(alignment: .center, spacing: 8) {
                            RoundedRectangle(cornerRadius: 1.5, style: .continuous)
                                .fill(item.holiday.isPublicHoliday ? Color.red : Color.orange)
                                .frame(width: 2.5, height: 24)

                            VStack(alignment: .leading, spacing: 1) {
                                HStack(spacing: 4) {
                                    Text(item.holiday.title(script: script))
                                        .font(.caption.weight(.medium))
                                        .foregroundStyle(.primary)
                                        .lineLimit(1)
                                    if let note = item.holiday.note(script: script) {
                                        Text("(\(note))")
                                            .font(.caption2)
                                            .foregroundStyle(.secondary)
                                            .lineLimit(1)
                                    }
                                }
                                HStack(spacing: 4) {
                                    Text(item.bsDate.menuBarLabel(script: script))
                                        .font(.caption2)
                                        .foregroundStyle(.secondary)
                                    Text("·").font(.caption2).foregroundStyle(.tertiary)
                                    Text(item.adDate.formatted(.dateTime.day().month(.abbreviated)))
                                        .font(.caption2.monospacedDigit())
                                        .foregroundStyle(.secondary)
                                }
                            }

                            Spacer(minLength: 4)

                            Text(NepaliHolidays.countdownLabel(from: today, to: item.adDate, script: script, calendar: calendar))
                                .font(.caption2.monospacedDigit())
                                .foregroundStyle(calendar.isDate(item.adDate, inSameDayAs: today) ? Color.accentColor : .secondary)
                        }
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                }
            }
        }
    }
}

/// Compact inline BS ⇄ AD Date Converter card with one-click copy buttons.
struct NepaliDateConverterView: View {
    let today: Date
    let script: NepaliScript
    var onClose: () -> Void

    @State private var adDate: Date
    @State private var bsYear: Int
    @State private var bsMonth: Int
    @State private var bsDay: Int
    @State private var copiedBS = false
    @State private var copiedAD = false

    private let calendar = Calendar.current

    init(today: Date, script: NepaliScript, onClose: @escaping () -> Void) {
        self.today = today
        self.script = script
        self.onClose = onClose
        _adDate = State(initialValue: today)
        let bs = NepaliCalendar.from(adDate: today) ?? BSDate(year: 2083, month: 1, day: 1)
        _bsYear = State(initialValue: bs.year)
        _bsMonth = State(initialValue: bs.month)
        _bsDay = State(initialValue: bs.day)
    }

    var body: some View {
        let convertedBS = NepaliCalendar.from(adDate: adDate, calendar: calendar)
        let maxBSDay = NepaliCalendar.daysInMonth(year: bsYear, month: bsMonth)
        let clampedDay = min(bsDay, maxBSDay)
        let selectedBS = BSDate(year: bsYear, month: bsMonth, day: clampedDay)
        let convertedAD = NepaliCalendar.toADDate(selectedBS, calendar: calendar)

        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Label("Date Converter", systemImage: "arrow.left.arrow.right")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
                Spacer()
                Button {
                    onClose()
                } label: {
                    Image(systemName: "xmark.circle.fill")
                        .font(.system(size: 12))
                        .foregroundStyle(.tertiary)
                }
                .buttonStyle(.plain)
                .help("Close converter")
            }

            // AD -> BS
            VStack(alignment: .leading, spacing: 4) {
                HStack {
                    Text("AD → BS")
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(.secondary)
                    Spacer()
                    DatePicker("", selection: $adDate, displayedComponents: .date)
                        .labelsHidden()
                        .datePickerStyle(.field)
                        .controlSize(.small)
                }
                if let convertedBS {
                    let resultText = convertedBS.fullFormatted(adDate: adDate, script: script, calendar: calendar)
                    resultRow(resultText, copied: copiedBS) {
                        copyText(resultText)
                        copiedBS = true
                        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { copiedBS = false }
                    }
                } else {
                    Text("Outside BS 2000–2099 range")
                        .font(.caption2).foregroundStyle(.secondary)
                }
            }

            Divider()

            // BS -> AD
            VStack(alignment: .leading, spacing: 4) {
                Text("BS → AD")
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(.secondary)

                HStack(spacing: 4) {
                    Picker("Day", selection: $bsDay) {
                        ForEach(1...maxBSDay, id: \.self) { d in
                            Text(NepaliCalendar.formatNumber(d, script: script)).tag(d)
                        }
                    }
                    .labelsHidden()
                    .controlSize(.small)
                    .frame(width: 52)

                    Picker("Month", selection: $bsMonth) {
                        ForEach(1...12, id: \.self) { m in
                            Text(NepaliCalendar.monthName(m, script: script)).tag(m)
                        }
                    }
                    .labelsHidden()
                    .controlSize(.small)

                    Picker("Year", selection: $bsYear) {
                        ForEach(NepaliCalendar.minYear...NepaliCalendar.maxYear, id: \.self) { y in
                            Text(NepaliCalendar.formatNumber(y, script: script)).tag(y)
                        }
                    }
                    .labelsHidden()
                    .controlSize(.small)
                    .frame(width: 72)
                }

                if let convertedAD {
                    let resultText = convertedAD.formatted(.dateTime.weekday(.wide).day().month(.wide).year())
                    resultRow(resultText, copied: copiedAD) {
                        copyText(resultText)
                        copiedAD = true
                        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { copiedAD = false }
                    }
                }
            }
        }
        .padding(10)
        .background(
            RoundedRectangle(cornerRadius: 8, style: .continuous)
                .fill(.quaternary.opacity(0.45))
        )
        .onChange(of: bsYear) { _, _ in
            let maxD = NepaliCalendar.daysInMonth(year: bsYear, month: bsMonth)
            if bsDay > maxD { bsDay = maxD }
        }
        .onChange(of: bsMonth) { _, _ in
            let maxD = NepaliCalendar.daysInMonth(year: bsYear, month: bsMonth)
            if bsDay > maxD { bsDay = maxD }
        }
    }

    private func resultRow(_ text: String, copied: Bool, onCopy: @escaping () -> Void) -> some View {
        HStack(spacing: 6) {
            Text(text)
                .font(.caption.weight(.medium))
                .foregroundStyle(.primary)
                .lineLimit(1)
            Spacer()
            Button(action: onCopy) {
                Image(systemName: copied ? "checkmark" : "doc.on.doc")
                    .font(.system(size: 10, weight: .medium))
                    .foregroundStyle(copied ? Color.accentColor : .secondary)
            }
            .buttonStyle(.borderless)
            .help(copied ? "Copied" : "Copy converted date")
        }
        .padding(.horizontal, 7)
        .padding(.vertical, 4)
        .background(
            RoundedRectangle(cornerRadius: 5, style: .continuous)
                .fill(.background.opacity(0.6))
        )
    }

    private func copyText(_ text: String) {
        let pb = NSPasteboard.general
        pb.clearContents()
        pb.setString(text, forType: .string)
    }
}
