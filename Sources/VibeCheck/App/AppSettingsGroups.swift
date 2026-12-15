import Foundation
import Observation
import SwiftUI

/// Writes one setting under its key; a structural change also tells the menu bar to rebuild and re-measure.
/// Shared by `AppSettings` and its groups so every key is saved the same way.
struct SettingsWriter {
    let defaults: UserDefaults

    func save(_ value: Any, _ key: String, structural: Bool) {
        defaults.set(value, forKey: key)
        if structural { NotificationCenter.default.post(name: .vibeCheckSettingsChanged, object: nil) }
    }
}

/// Menu bar look and notch behaviour. Keys are the same flat keys as before the grouping.
@Observable
@MainActor
final class MenuBarGroup {
    @ObservationIgnored private let writer: SettingsWriter

    var style: MenuBarStyle {
        didSet { writer.save(style.rawValue, "menuBarStyle", structural: true) }
    }
    var spacing: MenuBarSpacing {
        didSet { writer.save(spacing.rawValue, "menuBarSpacing", structural: true) }
    }
    var customItemSpacing: Int {
        didSet {
            let clamped = MenuBarSpacing.clampItem(customItemSpacing)
            if clamped != customItemSpacing { customItemSpacing = clamped; return }
            writer.save(customItemSpacing, "menuBarCustomItemSpacing", structural: true)
        }
    }
    var customElementSpacing: Int {
        didSet {
            let clamped = MenuBarSpacing.clampElement(customElementSpacing)
            if clamped != customElementSpacing { customElementSpacing = clamped; return }
            writer.save(customElementSpacing, "menuBarCustomElementSpacing", structural: true)
        }
    }
    /// Resolved gap between modules in the combined item.
    var between: CGFloat { spacing == .custom ? CGFloat(customItemSpacing) : spacing.between }
    /// Resolved empty space on each side of an item.
    var padding: CGFloat { spacing == .custom ? CGFloat(customItemSpacing) / 2 : spacing.padding }
    /// Resolved default gap between elements inside each item.
    var inner: CGFloat { spacing == .custom ? CGFloat(customElementSpacing) : spacing.inner }
    var autoFitNotch: Bool {
        didSet { writer.save(autoFitNotch, "autoFitNotch", structural: true) }
    }
    /// At most this many stats beside the notch (0 = as many as fit).
    var notchMaxStats: Int {
        didSet { writer.save(notchMaxStats, "notchMaxStats", structural: true) }
    }
    /// Notch auto-collapse state (per Mac, not part of backups): the one-time notice was shown; VibeCheck
    /// switched to the combined item by itself; the owner switched back to separate items, so don't again.
    var notchNoticeShown: Bool {
        didSet { writer.save(notchNoticeShown, "notchNoticeShown", structural: false) }
    }
    var notchAutoCollapsed: Bool {
        didSet { writer.save(notchAutoCollapsed, "notchAutoCollapsed", structural: false) }
    }
    var notchCollapseOptOut: Bool {
        didSet { writer.save(notchCollapseOptOut, "notchCollapseOptOut", structural: false) }
    }
    var showVibeRing: Bool {
        didSet { writer.save(showVibeRing, "showVibeRing", structural: true) }
    }
    var colorful: Bool {
        didSet { writer.save(colorful, "colorfulMenuBar", structural: false) }
    }
    /// Menu bar ring shows the vibe color even while vibing (off: monochrome until mid / cooked).
    var alwaysColorRing: Bool {
        didSet { writer.save(alwaysColorRing, "alwaysColorRing", structural: false) }
    }
    /// The ring pulses while a hook (an agent) is waiting for you.
    var pulseOnNeedsInput: Bool {
        didSet { writer.save(pulseOnNeedsInput, "pulseOnAgentNeedsInput", structural: false) }
    }
    /// The ring is drawn when it's on, and always in the ring-only style.
    var ringVisible: Bool { showVibeRing || style == .ring }

    /// `isNewInstall`: no saved modules yet. New installs start with just the vibe ring (the deck has
    /// everything else); an existing install without a stored choice keeps the combined item.
    init(defaults: UserDefaults, isNewInstall: Bool) {
        writer = SettingsWriter(defaults: defaults)
        style = defaults.string(forKey: "menuBarStyle").flatMap(MenuBarStyle.init(rawValue:))
            ?? (isNewInstall ? .ring : .combined)
        spacing = defaults.string(forKey: "menuBarSpacing").flatMap(MenuBarSpacing.init(rawValue:)) ?? .normal
        let savedItemSpacing = defaults.object(forKey: "menuBarCustomItemSpacing") as? Int
        customItemSpacing = savedItemSpacing.map(MenuBarSpacing.clampItem) ?? MenuBarSpacing.defaultCustomItem
        let savedElementSpacing = defaults.object(forKey: "menuBarCustomElementSpacing") as? Int
        customElementSpacing = savedElementSpacing.map(MenuBarSpacing.clampElement) ?? MenuBarSpacing.defaultCustomElement
        autoFitNotch = defaults.object(forKey: "autoFitNotch") as? Bool ?? true
        notchMaxStats = defaults.integer(forKey: "notchMaxStats")
        notchNoticeShown = defaults.bool(forKey: "notchNoticeShown")
        notchAutoCollapsed = defaults.bool(forKey: "notchAutoCollapsed")
        notchCollapseOptOut = defaults.bool(forKey: "notchCollapseOptOut")
        showVibeRing = defaults.object(forKey: "showVibeRing") as? Bool ?? true
        colorful = defaults.object(forKey: "colorfulMenuBar") as? Bool ?? true
        alwaysColorRing = defaults.bool(forKey: "alwaysColorRing")
        pulseOnNeedsInput = defaults.bool(forKey: "pulseOnAgentNeedsInput")
    }
}

@Observable
@MainActor
final class ClockGroup {
    @ObservationIgnored private let defaults: UserDefaults
    @ObservationIgnored private let writer: SettingsWriter

    var format: ClockFormat {
        didSet { writer.save(format.rawValue, "clockFormat", structural: true) }
    }
    var customFormat: String {
        didSet { writer.save(customFormat, "clockCustomFormat", structural: true) }
    }
    var showSeconds: Bool {
        didSet { writer.save(showSeconds, "clockShowSeconds", structural: true) }
    }
    var showWeekNumberInMenuBar: Bool {
        didSet { writer.save(showWeekNumberInMenuBar, "clockShowWeekNumberInMenuBar", structural: true) }
    }
    var showYearInMenuBar: Bool {
        didSet { writer.save(showYearInMenuBar, "clockShowYearInMenuBar", structural: true) }
    }
    var showWeekNumbersInCalendar: Bool {
        didSet { writer.save(showWeekNumbersInCalendar, "clockShowWeekNumbersInCalendar", structural: false) }
    }
    /// Enable Bikram Sambat (Nepali Calendar) support in Date & Time.
    var nepaliCalendarEnabled: Bool {
        didSet { writer.save(nepaliCalendarEnabled, "clockNepaliCalendarEnabled", structural: true) }
    }
    /// Open the Date & Time calendar in BS view by default when Nepali Calendar is enabled.
    var nepaliCalendarDefaultView: Bool {
        didSet { writer.save(nepaliCalendarDefaultView, "clockNepaliCalendarDefaultView", structural: false) }
    }
    /// Script for BS dates, headers, and Nepal holiday names (Devanagari or English).
    var nepaliScript: NepaliScript {
        didSet { writer.save(nepaliScript.rawValue, "clockNepaliScript", structural: true) }
    }
    /// Show the compact BS date badge (e.g. `१४ मंसिर` / `14 Mangsir`) beside the Date & Time menu bar item.
    var nepaliDateInMenuBar: Bool {
        didSet { writer.save(nepaliDateInMenuBar, "clockNepaliDateInMenuBar", structural: true) }
    }
    /// Include the BS year in the menu bar BS date badge (e.g. `१४ मंसिर २०८३` / `14 Mangsir 2083`).
    var nepaliShowYearInMenuBar: Bool {
        didSet { writer.save(nepaliShowYearInMenuBar, "clockNepaliShowYearInMenuBar", structural: true) }
    }
    /// Highlight Nepal public holidays in red and show upcoming festivals/holidays.
    var showNepaliHolidays: Bool {
        didSet { writer.save(showNepaliHolidays, "clockShowNepaliHolidays", structural: false) }
    }
    /// What the menu bar calendar icon shows (date, weekday & date, week & date, or week number).
    var calendarIconStyle: CalendarIconStyle {
        didSet { writer.save(calendarIconStyle.rawValue, "clockCalendarIconStyle", structural: true) }
    }
    /// User-dragged Date & Time popover height (0 = fit content automatically).
    var panelHeight: Double {
        didSet {
            let clamped = panelHeight <= 0 ? 0 : min(max(panelHeight, 260), 1400)
            if clamped != panelHeight { panelHeight = clamped; return }
            writer.save(panelHeight, "clockPanelHeight", structural: false)
        }
    }
    /// Opt-in Apple Calendar events in the Clock panel (asks for Calendar access only when enabled).
    var showCalendarEvents: Bool {
        didSet {
            writer.save(showCalendarEvents, "clockShowCalendarEvents", structural: false)
            if showCalendarEvents { CalendarStore.shared.activate(requestAccess: true) }
        }
    }
    /// Agenda lookahead in days (1, 3, 7 or 14).
    var calendarDaysAhead: Int {
        didSet { writer.save(calendarDaysAhead, "clockCalendarDaysAhead", structural: false) }
    }
    var showAllDayEvents: Bool {
        didSet { writer.save(showAllDayEvents, "clockShowAllDayEvents", structural: false) }
    }
    var hidePastEventsToday: Bool {
        didSet { writer.save(hidePastEventsToday, "clockHidePastEventsToday", structural: false) }
    }
    /// Show the room / location and meeting link under each agenda event (on by default).
    var showEventPlace: Bool {
        didSet { writer.save(showEventPlace, "clockShowEventPlace", structural: false) }
    }
    /// Show dated Apple Reminders alongside calendar events in the Clock agenda.
    var showRemindersInAgenda: Bool {
        didSet {
            writer.save(showRemindersInAgenda, "clockShowRemindersInAgenda", structural: false)
            if showRemindersInAgenda { RemindersStore.shared.activate(requestAccess: true) }
        }
    }
    /// Show reminder list dots on calendar grid cells.
    var showReminderDotsInCalendar: Bool {
        didSet { writer.save(showReminderDotsInCalendar, "clockShowReminderDotsInCalendar", structural: false) }
    }
    /// Show overdue reminders at the top of the Calendar agenda.
    var showOverdueRemindersInAgenda: Bool {
        didSet { writer.save(showOverdueRemindersInAgenda, "clockShowOverdueRemindersInAgenda", structural: false) }
    }
    /// Show undated reminders in the Calendar agenda.
    var showUndatedRemindersInAgenda: Bool {
        didSet { writer.save(showUndatedRemindersInAgenda, "clockShowUndatedRemindersInAgenda", structural: false) }
    }
    /// Show completed reminders in the Calendar agenda.
    var showCompletedRemindersInAgenda: Bool {
        didSet { writer.save(showCompletedRemindersInAgenda, "clockShowCompletedRemindersInAgenda", structural: false) }
    }
    /// Reminder lists unchecked by the user (per Mac, not in settings backup).
    var hiddenReminderListIDs: Set<String> {
        didSet {
            defaults.set(Array(hiddenReminderListIDs), forKey: "clockHiddenReminderListIDs")
        }
    }
    /// Calendars unchecked by the user (per Mac, not in settings backup).
    var hiddenCalendarIDs: Set<String> {
        didSet {
            defaults.set(Array(hiddenCalendarIDs), forKey: "clockHiddenCalendarIDs")
            NotificationCenter.default.post(name: .vibeCheckCalendarChanged, object: nil)
        }
    }
    /// Standalone "Next Event" item in the menu bar (off by default).
    var nextEventInMenuBar: Bool {
        didSet {
            writer.save(nextEventInMenuBar, "clockNextEventInMenuBar", structural: true)
            if nextEventInMenuBar {
                if !showCalendarEvents { showCalendarEvents = true }
                CalendarStore.shared.activate(requestAccess: true)
            }
        }
    }
    var nextEventShowTitle: Bool {
        didSet { writer.save(nextEventShowTitle, "clockNextEventShowTitle", structural: true) }
    }
    var nextEventOnlyVideoCalls: Bool {
        didSet { writer.save(nextEventOnlyVideoCalls, "clockNextEventOnlyVideoCalls", structural: true) }
    }
    var nextEventShowDuringEntireEvent: Bool {
        didSet { writer.save(nextEventShowDuringEntireEvent, "clockNextEventShowDuringEntireEvent", structural: true) }
    }
    var nextEventClickToJoin: Bool {
        didSet { writer.save(nextEventClickToJoin, "clockNextEventClickToJoin", structural: false) }
    }
    /// Show an inline "Join" button inside the Next Event menu bar item for upcoming/active video calls.
    var nextEventShowJoinButton: Bool {
        didSet { writer.save(nextEventShowJoinButton, "clockNextEventShowJoinButton", structural: true) }
    }
    var nextEventMaxWidth: Int {
        didSet { writer.save(nextEventMaxWidth, "clockNextEventMaxWidth", structural: true) }
    }
    var nextEventLookaheadHours: Int {
        didSet { writer.save(nextEventLookaheadHours, "clockNextEventLookaheadHours", structural: true) }
    }
    /// Fullscreen or banner alerts right before meetings start.
    var meetingAlertStyle: MeetingAlertStyle {
        didSet {
            writer.save(meetingAlertStyle.rawValue, "clockMeetingAlertStyle", structural: true)
            if meetingAlertStyle != .off {
                if !showCalendarEvents { showCalendarEvents = true }
                CalendarStore.shared.activate(requestAccess: true)
            }
        }
    }
    var meetingAlertLeadMinutes: Int {
        didSet { writer.save(meetingAlertLeadMinutes, "clockMeetingAlertLeadMinutes", structural: true) }
    }
    var meetingAlertOnlyVideoCalls: Bool {
        didSet { writer.save(meetingAlertOnlyVideoCalls, "clockMeetingAlertOnlyVideoCalls", structural: true) }
    }
    var meetingAlertOnlyWithAlarm: Bool {
        didSet { writer.save(meetingAlertOnlyWithAlarm, "clockMeetingAlertOnlyWithAlarm", structural: true) }
    }
    var meetingAlertSuppressDuringCall: Bool {
        didSet { writer.save(meetingAlertSuppressDuringCall, "clockMeetingAlertSuppressDuringCall", structural: false) }
    }
    var meetingAlertPlaySound: Bool {
        didSet { writer.save(meetingAlertPlaySound, "clockMeetingAlertPlaySound", structural: false) }
    }
    var meetingAlertSound: ChimeSound {
        didSet { writer.save(meetingAlertSound.rawValue, "clockMeetingAlertSound", structural: false) }
    }
    var meetingAlertBackdrop: MeetingAlertBackdrop {
        didSet { writer.save(meetingAlertBackdrop.rawValue, "clockMeetingAlertBackdrop", structural: false) }
    }
    var meetingAlertDisplays: MeetingAlertDisplays {
        didSet { writer.save(meetingAlertDisplays.rawValue, "clockMeetingAlertDisplays", structural: false) }
    }
    var meetingAlertShowPlace: Bool {
        didSet { writer.save(meetingAlertShowPlace, "clockMeetingAlertShowPlace", structural: false) }
    }
    var meetingAlertShowLink: Bool {
        didSet { writer.save(meetingAlertShowLink, "clockMeetingAlertShowLink", structural: false) }
    }
    var meetingAlertShowAttendees: Bool {
        didSet { writer.save(meetingAlertShowAttendees, "clockMeetingAlertShowAttendees", structural: false) }
    }
    var meetingAlertShowNotes: Bool {
        didSet { writer.save(meetingAlertShowNotes, "clockMeetingAlertShowNotes", structural: false) }
    }
    /// Snooze lengths offered on the fullscreen alert, in minutes.
    var meetingAlertSnoozeOptions: MeetingAlertSnoozeOptions {
        didSet { writer.save(meetingAlertSnoozeOptions.rawValue, "clockMeetingAlertSnoozeOptions", structural: false) }
    }
    /// Close the fullscreen alert on its own after this many minutes (0 = stay until dismissed).
    var meetingAlertAutoDismissMinutes: Int {
        didSet { writer.save(meetingAlertAutoDismissMinutes, "clockMeetingAlertAutoDismissMinutes", structural: false) }
    }

    /// What the fullscreen alert shows and how it looks.
    var meetingAlertAppearance: MeetingAlertAppearance {
        MeetingAlertAppearance(backdrop: meetingAlertBackdrop,
                               showPlace: meetingAlertShowPlace,
                               showLink: meetingAlertShowLink,
                               showAttendees: meetingAlertShowAttendees,
                               showNotes: meetingAlertShowNotes,
                               snoozeOptions: meetingAlertSnoozeOptions)
    }
    /// Optional subtle chime on the hour or half-hour during active hours.
    var hourlyChimeEnabled: Bool {
        didSet { writer.save(hourlyChimeEnabled, "clockHourlyChimeEnabled", structural: true) }
    }
    var hourlyChimeCadence: ChimeCadence {
        didSet { writer.save(hourlyChimeCadence.rawValue, "clockHourlyChimeCadence", structural: true) }
    }
    var hourlyChimeSound: ChimeSound {
        didSet { writer.save(hourlyChimeSound.rawValue, "clockHourlyChimeSound", structural: false) }
    }
    var hourlyChimeVolume: Double {
        didSet { writer.save(hourlyChimeVolume, "clockHourlyChimeVolume", structural: false) }
    }
    /// Active hours start & end in minutes since midnight (e.g. 9*60 = 09:00, 18*60 = 18:00).
    var hourlyChimeStartMinute: Int {
        didSet { writer.save(hourlyChimeStartMinute, "clockHourlyChimeStartMinute", structural: false) }
    }
    var hourlyChimeEndMinute: Int {
        didSet { writer.save(hourlyChimeEndMinute, "clockHourlyChimeEndMinute", structural: false) }
    }
    var worldClocks: [WorldClock] {
        didSet {
            if let data = try? JSONEncoder().encode(worldClocks) { defaults.set(data, forKey: "worldClocks") }
            let oldPinned = oldValue.filter(\.showInMenuBar).map { "\($0.menuBarTag)|\($0.timeZoneID)" }
            let newPinned = worldClocks.filter(\.showInMenuBar).map { "\($0.menuBarTag)|\($0.timeZoneID)" }
            if oldPinned != newPinned {
                NotificationCenter.default.post(name: .vibeCheckSettingsChanged, object: nil)
            }
        }
    }
    /// While the clock panel is open its seconds tick even if the menu bar shows minutes only.
    @ObservationIgnored var isPanelOpen = false

    init(defaults: UserDefaults) {
        self.defaults = defaults
        writer = SettingsWriter(defaults: defaults)
        format = defaults.string(forKey: "clockFormat").flatMap(ClockFormat.init(rawValue:)) ?? .dayTime
        customFormat = defaults.string(forKey: "clockCustomFormat") ?? "EEE d MMM HH:mm"
        showSeconds = defaults.bool(forKey: "clockShowSeconds")
        showWeekNumberInMenuBar = defaults.bool(forKey: "clockShowWeekNumberInMenuBar")
        showYearInMenuBar = defaults.bool(forKey: "clockShowYearInMenuBar")
        showWeekNumbersInCalendar = defaults.bool(forKey: "clockShowWeekNumbersInCalendar")
        nepaliCalendarEnabled = defaults.bool(forKey: "clockNepaliCalendarEnabled")
        nepaliCalendarDefaultView = defaults.object(forKey: "clockNepaliCalendarDefaultView") as? Bool ?? true
        nepaliScript = defaults.string(forKey: "clockNepaliScript").flatMap(NepaliScript.init(rawValue:)) ?? .devanagari
        nepaliDateInMenuBar = defaults.bool(forKey: "clockNepaliDateInMenuBar")
        nepaliShowYearInMenuBar = defaults.bool(forKey: "clockNepaliShowYearInMenuBar")
        showNepaliHolidays = defaults.object(forKey: "clockShowNepaliHolidays") as? Bool ?? true
        calendarIconStyle = defaults.string(forKey: "clockCalendarIconStyle").flatMap(CalendarIconStyle.init(rawValue:)) ?? .day
        let savedPanelH = defaults.double(forKey: "clockPanelHeight")
        panelHeight = savedPanelH > 0 ? min(max(savedPanelH, 260), 1400) : 0
        showCalendarEvents = defaults.bool(forKey: "clockShowCalendarEvents")
        let savedDays = defaults.integer(forKey: "clockCalendarDaysAhead")
        calendarDaysAhead = [1, 3, 7, 14].contains(savedDays) ? savedDays : 7
        showAllDayEvents = defaults.object(forKey: "clockShowAllDayEvents") as? Bool ?? true
        hidePastEventsToday = defaults.bool(forKey: "clockHidePastEventsToday")
        showEventPlace = defaults.object(forKey: "clockShowEventPlace") as? Bool ?? true
        showRemindersInAgenda = defaults.bool(forKey: "clockShowRemindersInAgenda")
        showReminderDotsInCalendar = defaults.object(forKey: "clockShowReminderDotsInCalendar") as? Bool ?? true
        showOverdueRemindersInAgenda = defaults.object(forKey: "clockShowOverdueRemindersInAgenda") as? Bool ?? true
        showUndatedRemindersInAgenda = defaults.bool(forKey: "clockShowUndatedRemindersInAgenda")
        showCompletedRemindersInAgenda = defaults.bool(forKey: "clockShowCompletedRemindersInAgenda")
        hiddenReminderListIDs = Set(defaults.stringArray(forKey: "clockHiddenReminderListIDs") ?? [])
        hiddenCalendarIDs = Set(defaults.stringArray(forKey: "clockHiddenCalendarIDs") ?? [])
        nextEventInMenuBar = defaults.bool(forKey: "clockNextEventInMenuBar")
        nextEventShowTitle = defaults.object(forKey: "clockNextEventShowTitle") as? Bool ?? true
        nextEventOnlyVideoCalls = defaults.bool(forKey: "clockNextEventOnlyVideoCalls")
        nextEventShowDuringEntireEvent = defaults.object(forKey: "clockNextEventShowDuringEntireEvent") as? Bool ?? true
        nextEventClickToJoin = defaults.bool(forKey: "clockNextEventClickToJoin")
        nextEventShowJoinButton = defaults.object(forKey: "clockNextEventShowJoinButton") as? Bool ?? true
        let savedMaxW = defaults.integer(forKey: "clockNextEventMaxWidth")
        nextEventMaxWidth = [120, 160, 200].contains(savedMaxW) ? savedMaxW : 160
        let savedLookahead = defaults.integer(forKey: "clockNextEventLookaheadHours")
        nextEventLookaheadHours = [1, 2, 4, 8, 24].contains(savedLookahead) ? savedLookahead : 4
        meetingAlertStyle = defaults.string(forKey: "clockMeetingAlertStyle").flatMap(MeetingAlertStyle.init(rawValue:)) ?? .off
        let savedLead = defaults.object(forKey: "clockMeetingAlertLeadMinutes") as? Int
        meetingAlertLeadMinutes = savedLead.flatMap { [0, 1, 2, 5].contains($0) ? $0 : nil } ?? 1
        meetingAlertOnlyVideoCalls = defaults.object(forKey: "clockMeetingAlertOnlyVideoCalls") as? Bool ?? true
        meetingAlertOnlyWithAlarm = defaults.bool(forKey: "clockMeetingAlertOnlyWithAlarm")
        meetingAlertSuppressDuringCall = defaults.object(forKey: "clockMeetingAlertSuppressDuringCall") as? Bool ?? true
        meetingAlertPlaySound = defaults.object(forKey: "clockMeetingAlertPlaySound") as? Bool ?? true
        meetingAlertSound = defaults.string(forKey: "clockMeetingAlertSound").flatMap(ChimeSound.init(rawValue:)) ?? .glass
        meetingAlertBackdrop = defaults.string(forKey: "clockMeetingAlertBackdrop").flatMap(MeetingAlertBackdrop.init(rawValue:)) ?? .vibrant
        meetingAlertDisplays = defaults.string(forKey: "clockMeetingAlertDisplays").flatMap(MeetingAlertDisplays.init(rawValue:)) ?? .all
        meetingAlertShowPlace = defaults.object(forKey: "clockMeetingAlertShowPlace") as? Bool ?? true
        meetingAlertShowLink = defaults.object(forKey: "clockMeetingAlertShowLink") as? Bool ?? true
        meetingAlertShowAttendees = defaults.object(forKey: "clockMeetingAlertShowAttendees") as? Bool ?? true
        meetingAlertShowNotes = defaults.bool(forKey: "clockMeetingAlertShowNotes")
        meetingAlertSnoozeOptions = defaults.string(forKey: "clockMeetingAlertSnoozeOptions").flatMap(MeetingAlertSnoozeOptions.init(rawValue:)) ?? .oneAndFive
        let savedAuto = defaults.object(forKey: "clockMeetingAlertAutoDismissMinutes") as? Int
        meetingAlertAutoDismissMinutes = savedAuto.flatMap { [0, 1, 2, 5, 10].contains($0) ? $0 : nil } ?? 0
        hourlyChimeEnabled = defaults.bool(forKey: "clockHourlyChimeEnabled")
        hourlyChimeCadence = defaults.string(forKey: "clockHourlyChimeCadence").flatMap(ChimeCadence.init(rawValue:)) ?? .hourly
        hourlyChimeSound = defaults.string(forKey: "clockHourlyChimeSound").flatMap(ChimeSound.init(rawValue:)) ?? .tink
        let savedVol = defaults.object(forKey: "clockHourlyChimeVolume") as? Double
        hourlyChimeVolume = savedVol.map { min(max($0, 0.1), 1.0) } ?? 0.5
        hourlyChimeStartMinute = defaults.object(forKey: "clockHourlyChimeStartMinute") as? Int ?? 9 * 60
        hourlyChimeEndMinute = defaults.object(forKey: "clockHourlyChimeEndMinute") as? Int ?? 18 * 60
        worldClocks = defaults.data(forKey: "worldClocks")
            .flatMap { try? JSONDecoder().decode([WorldClock].self, from: $0) } ?? WorldClock.defaults
    }

    var formatStyle: ClockFormatStyle {
        ClockFormatStyle(format: format, seconds: showSeconds, customFormat: customFormat,
                         showWeekNumber: showWeekNumberInMenuBar, showYear: showYearInMenuBar)
    }

    var menuBarWorldClocks: [WorldClock] {
        Array(worldClocks.filter(\.showInMenuBar).prefix(3))
    }

    /// Width that fits the clock's widest possible text in the current format, so it never jiggles.
    var textWidth: CGFloat {
        let widest = DateComponents(calendar: .current, year: 2026, month: 9, day: 30, hour: 22, minute: 58, second: 58).date ?? Date()
        let text = formatStyle.format(widest)
        let font = NSFont.monospacedDigitSystemFont(ofSize: 13, weight: .medium)
        return ceil((text as NSString).size(withAttributes: [.font: font]).width) + 2
    }

    /// Fixed width for one pinned menu bar world clock badge (`NYC 22:58`).
    func worldClockWidth(for clock: WorldClock) -> CGFloat {
        let widest = DateComponents(calendar: .current, year: 2026, month: 9, day: 30, hour: 22, minute: 58).date ?? Date()
        let sample = "\(clock.menuBarTag) \(clock.formattedTime(at: widest))"
        let font = NSFont.monospacedDigitSystemFont(ofSize: 11, weight: .medium)
        return ceil((sample as NSString).size(withAttributes: [.font: font]).width) + 2
    }

    /// Fixed width that fits the widest BS date in the active script (`३२ कार्तिक २०८३` / `32 Shrawan 2083`), so the menu bar never jiggles.
    var nepaliDateWidth: CGFloat {
        let font = NSFont.monospacedDigitSystemFont(ofSize: 12, weight: .medium)
        let months = nepaliScript == .devanagari ? NepaliCalendar.devanagariMonths : NepaliCalendar.englishMonths
        let daySample = NepaliCalendar.formatNumber(32, script: nepaliScript)
        let yearSuffix = nepaliShowYearInMenuBar ? " \(NepaliCalendar.formatNumber(2088, script: nepaliScript))" : ""
        let maxW = months.map { month in
            ceil(("\(daySample) \(month)\(yearSuffix)" as NSString).size(withAttributes: [.font: font]).width)
        }.max() ?? 64
        return maxW + 4
    }
}

@Observable
@MainActor
final class WeatherGroup {
    @ObservationIgnored private let defaults: UserDefaults

    var location: WeatherLocation? {
        didSet {
            defaults.set(location.flatMap { try? JSONEncoder().encode($0) }, forKey: "weatherLocation")
            WeatherStore.shared.refresh()
        }
    }
    var unit: TemperatureUnit {
        didSet {
            defaults.set(unit.rawValue, forKey: "temperatureUnit")
            WeatherStore.shared.refresh()
        }
    }

    init(defaults: UserDefaults) {
        self.defaults = defaults
        location = defaults.data(forKey: "weatherLocation")
            .flatMap { try? JSONDecoder().decode(WeatherLocation.self, from: $0) }
        unit = defaults.string(forKey: "temperatureUnit").flatMap(TemperatureUnit.init(rawValue:))
            ?? (Locale.current.measurementSystem == .us ? .fahrenheit : .celsius)
    }
}

/// The To-do module: which Reminders list it shows ("" = the default list for new reminders).
@Observable
@MainActor
final class TodoGroup {
    @ObservationIgnored private let writer: SettingsWriter

    var listID: String {
        didSet {
            writer.save(listID, "todoListID", structural: false)
            RemindersStore.shared.reload()
        }
    }

    init(defaults: UserDefaults) {
        writer = SettingsWriter(defaults: defaults)
        listID = defaults.string(forKey: "todoListID") ?? ""
    }
}

/// Keep Awake sessions, triggers and schedule, plus the related agent / Bluetooth switches.
@Observable
@MainActor
final class KeepAwakeGroup {
    @ObservationIgnored private let writer: SettingsWriter

    /// Length of a quick-start session in minutes (0 = indefinitely).
    var defaultMinutes: Int {
        didSet { writer.save(defaultMinutes, "keepAwakeDefaultMinutes", structural: false) }
    }
    /// Keep the display on too; off lets the screen sleep while the Mac stays awake.
    var displayOn: Bool {
        didSet { writer.save(displayOn, "keepAwakeDisplayOn", structural: false); KeepAwake.shared.check() }
    }
    /// End a session when on battery below this percent (0 = never).
    var batteryFloor: Int {
        didSet { writer.save(batteryFloor, "keepAwakeBatteryFloor", structural: false); KeepAwake.shared.check() }
    }
    var atLaunch: Bool {
        didSet { writer.save(atLaunch, "keepAwakeAtLaunch", structural: false) }
    }
    /// Time of day for "until" sessions started from Settings, in minutes after midnight.
    var untilMinute: Int {
        didSet { writer.save(untilMinute, "keepAwakeUntilMinute", structural: false) }
    }
    /// Notify when a session ends by itself.
    var notify: Bool {
        didSet { writer.save(notify, "keepAwakeNotify", structural: false) }
    }
    /// Global shortcut (modifier + A) that starts or stops a session.
    var hotkey: Bool {
        didSet { writer.save(hotkey, "keepAwakeHotkey", structural: true) }
    }
    /// Triggers: stay awake automatically while plugged in / while an external display is connected.
    var onPower: Bool {
        didSet { writer.save(onPower, "keepAwakeOnPower", structural: false); KeepAwake.shared.check() }
    }
    var withDisplay: Bool {
        didSet { writer.save(withDisplay, "keepAwakeWithDisplay", structural: false); KeepAwake.shared.check() }
    }
    /// Trigger: stay awake while files are arriving in `downloadsFolderURL` (`DownloadsWatcher`).
    var whileDownloading: Bool {
        didSet {
            writer.save(whileDownloading, "keepAwakeWhileDownloading", structural: false)
            DownloadsWatcher.shared.reset()
            KeepAwake.shared.check()
        }
    }
    /// Trigger: stay awake inside a weekly window (`schedule`).
    var onSchedule: Bool {
        didSet { writer.save(onSchedule, "keepAwakeOnSchedule", structural: false); KeepAwake.shared.check() }
    }
    /// Trigger: stay awake while an AI agent writes to its logs (`AgentWatch`).
    var whileAgentWorks: Bool {
        didSet {
            writer.save(whileAgentWorks, "keepAwakeWhileAgentWorks", structural: false)
            AgentUsageStore.shared.refresh()
            KeepAwake.shared.check()
        }
    }
    /// Trigger: stay awake while connected to the Wi-Fi network named in `wifiName`.
    /// Asks for Location permission when switched on (macOS hides network names without it).
    var whileOnWiFi: Bool {
        didSet {
            writer.save(whileOnWiFi, "keepAwakeWhileOnWiFi", structural: false)
            if whileOnWiFi { WiFiTrigger.shared.requestAccess() }
            KeepAwake.shared.check()
        }
    }
    var wifiName: String {
        didSet { writer.save(wifiName, "keepAwakeWiFiName", structural: false); KeepAwake.shared.check() }
    }
    /// Notify when an agent finishes a run of 10 minutes or more.
    var notifyAgentFinished: Bool {
        didSet { writer.save(notifyAgentFinished, "notifyAgentFinished", structural: false); AgentUsageStore.shared.refresh() }
    }
    var scheduleDays: Int {
        didSet { writer.save(scheduleDays, "keepAwakeScheduleDays", structural: false); KeepAwake.shared.check() }
    }
    var scheduleStart: Int {
        didSet { writer.save(scheduleStart, "keepAwakeScheduleStart", structural: false); KeepAwake.shared.check() }
    }
    var scheduleEnd: Int {
        didSet { writer.save(scheduleEnd, "keepAwakeScheduleEnd", structural: false); KeepAwake.shared.check() }
    }
    var schedule: AwakeSchedule {
        AwakeSchedule(days: scheduleDays, startMinute: scheduleStart, endMinute: scheduleEnd)
    }
    /// Folder the downloads trigger watches; empty means the user's Downloads folder.
    var downloadsFolder: String {
        didSet {
            writer.save(downloadsFolder, "keepAwakeDownloadsFolder", structural: false)
            DownloadsWatcher.shared.reset()
            KeepAwake.shared.check()
        }
    }
    var downloadsFolderURL: URL {
        downloadsFolder.isEmpty ? DownloadsWatcher.defaultFolder
            : URL(fileURLWithPath: downloadsFolder, isDirectory: true)
    }
    /// Turn Bluetooth off while the Mac sleeps, back on at wake (`BluetoothSnooze`).
    var bluetoothOffWhileAsleep: Bool {
        didSet {
            writer.save(bluetoothOffWhileAsleep, "bluetoothOffWhileAsleep", structural: false)
            if bluetoothOffWhileAsleep { BluetoothSnooze.shared.requestAccess() }
        }
    }
    /// Show a cup in the menu bar while a session runs.
    var showInMenuBar: Bool {
        didSet { writer.save(showInMenuBar, "keepAwakeShowInMenuBar", structural: true) }
    }
    /// A standalone Keep Awake item in the menu bar (always visible). Click toggles, right-click shows a menu.
    var menuBarItem: Bool {
        didSet { writer.save(menuBarItem, "keepAwakeMenuBarItem", structural: true) }
    }

    init(defaults: UserDefaults) {
        writer = SettingsWriter(defaults: defaults)
        defaultMinutes = defaults.object(forKey: "keepAwakeDefaultMinutes") as? Int ?? 0
        displayOn = defaults.object(forKey: "keepAwakeDisplayOn") as? Bool ?? true
        batteryFloor = defaults.object(forKey: "keepAwakeBatteryFloor") as? Int ?? 10
        atLaunch = defaults.bool(forKey: "keepAwakeAtLaunch")
        showInMenuBar = defaults.object(forKey: "keepAwakeShowInMenuBar") as? Bool ?? true
        menuBarItem = defaults.bool(forKey: "keepAwakeMenuBarItem")
        untilMinute = defaults.object(forKey: "keepAwakeUntilMinute") as? Int ?? 18 * 60
        notify = defaults.object(forKey: "keepAwakeNotify") as? Bool ?? true
        hotkey = defaults.object(forKey: "keepAwakeHotkey") as? Bool ?? true
        onPower = defaults.bool(forKey: "keepAwakeOnPower")
        withDisplay = defaults.bool(forKey: "keepAwakeWithDisplay")
        whileDownloading = defaults.bool(forKey: "keepAwakeWhileDownloading")
        downloadsFolder = defaults.string(forKey: "keepAwakeDownloadsFolder") ?? ""
        onSchedule = defaults.bool(forKey: "keepAwakeOnSchedule")
        whileAgentWorks = defaults.bool(forKey: "keepAwakeWhileAgentWorks")
        notifyAgentFinished = defaults.bool(forKey: "notifyAgentFinished")
        whileOnWiFi = defaults.bool(forKey: "keepAwakeWhileOnWiFi")
        wifiName = defaults.string(forKey: "keepAwakeWiFiName") ?? ""
        scheduleDays = defaults.object(forKey: "keepAwakeScheduleDays") as? Int ?? AwakeSchedule.weekdays
        scheduleStart = defaults.object(forKey: "keepAwakeScheduleStart") as? Int ?? 9 * 60
        scheduleEnd = defaults.object(forKey: "keepAwakeScheduleEnd") as? Int ?? 17 * 60
        bluetoothOffWhileAsleep = defaults.bool(forKey: "bluetoothOffWhileAsleep")
    }
}
