import AppKit
import EventKit
import Foundation
import Observation

// MARK: - Plain values (what crosses from EventKit's queue to the main actor)

/// One reminder, copied out of EventKit: `EKReminder` isn't Sendable, so nothing else leaves the fetch.
struct TodoItem: Identifiable, Equatable, Sendable {
    /// `calendarItemIdentifier`.
    let id: String
    var title: String
    var due: Date?
    /// The reminder has a time of day, not just a date.
    var dueHasTime = false
    var completed = false
    var completionDate: Date?
    var created: Date?
    var listID: String = ""
    var listTitle: String = ""
    var red: Double = 1.0
    var green: Double = 0.58
    var blue: Double = 0.0
    var notes: String? = nil
    var priority: Int = 0
}

/// A Reminders list (an `EKCalendar` for reminders).
struct TodoList: Identifiable, Equatable, Sendable {
    /// `calendarIdentifier`.
    let id: String
    var title: String
    /// sRGB components of the list's color.
    var red = 0.5, green = 0.5, blue = 0.5
}

/// Whether VibeCheck may read Reminders.
enum TodoAccess: Equatable, Sendable {
    /// Never asked: the prompt comes when the module is turned on or its panel opens.
    case notAsked
    case granted
    case denied
    /// Add-only access: VibeCheck can't show the list, so it's treated like denied.
    case writeOnly
    case restricted

    nonisolated static func from(_ status: EKAuthorizationStatus) -> TodoAccess {
        switch status {
        case .notDetermined: .notAsked
        case .fullAccess: .granted
        case .writeOnly: .writeOnly
        case .restricted: .restricted
        case .denied: .denied
        @unknown default: .denied
        }
    }
}

/// Where a reminder's due date falls; the open list is sorted in this order.
enum TodoDue: Int, Comparable, Sendable {
    case overdue, today, none, later
    static func < (a: TodoDue, b: TodoDue) -> Bool { a.rawValue < b.rawValue }
}

/// EventKit reminder priority buckets (`1...4` high, `5` medium, `6...9` low, `0` none).
enum TodoPriority: Int, CaseIterable, Identifiable, Sendable {
    case none = 0
    case low = 9
    case medium = 5
    case high = 1

    var id: Int { rawValue }

    nonisolated static func from(rawPriority: Int) -> TodoPriority {
        switch rawPriority {
        case 1...4: .high
        case 5: .medium
        case 6...9: .low
        default: .none
        }
    }

    var title: String {
        switch self {
        case .none: String(localized: "None")
        case .low: String(localized: "Low")
        case .medium: String(localized: "Medium")
        case .high: String(localized: "High")
        }
    }

    var marks: String? {
        switch self {
        case .none: nil
        case .low: "!"
        case .medium: "!!"
        case .high: "!!!"
        }
    }
}

// MARK: - Pure logic (tested)

enum TodoLogic {
    /// Completed tasks shown under "Completed".
    nonisolated static let completedLimit = 10
    /// How far back completed tasks are fetched.
    nonisolated static let completedDays = 7

    /// Due date from a reminder's components; `hasTime` when they carry an hour.
    nonisolated static func due(from components: DateComponents?, calendar: Calendar = .current) -> (date: Date, hasTime: Bool)? {
        guard let components, components.year != nil, components.month != nil, components.day != nil else { return nil }
        var parts = components
        let cal = parts.calendar ?? calendar
        parts.calendar = cal
        if parts.timeZone == nil { parts.timeZone = cal.timeZone }
        guard let date = cal.date(from: parts) else { return nil }
        return (date, components.hour != nil)
    }

    /// Builds the plain item from the values read off an `EKReminder`.
    nonisolated static func item(id: String, title: String?, dueComponents: DateComponents?, completed: Bool,
                                 completionDate: Date?, created: Date?,
                                 listID: String = "", listTitle: String = "",
                                 red: Double = 1.0, green: Double = 0.58, blue: Double = 0.0,
                                 notes: String? = nil, priority: Int = 0,
                                 calendar: Calendar = .current) -> TodoItem {
        let due = due(from: dueComponents, calendar: calendar)
        let trimmed = (title ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        return TodoItem(id: id, title: trimmed.isEmpty ? String(localized: "Untitled") : trimmed,
                        due: due?.date, dueHasTime: due?.hasTime ?? false, completed: completed,
                        completionDate: completed ? completionDate : nil, created: created,
                        listID: listID, listTitle: listTitle, red: red, green: green, blue: blue,
                        notes: notes, priority: priority)
    }

    /// Overdue: a timed reminder past its time, or a date-only one from an earlier day.
    nonisolated static func bucket(_ item: TodoItem, now: Date, calendar: Calendar = .current) -> TodoDue {
        guard let due = item.due else { return .none }
        if item.dueHasTime ? due < now : calendar.startOfDay(for: due) < calendar.startOfDay(for: now) { return .overdue }
        return calendar.isDate(due, inSameDayAs: now) ? .today : .later
    }

    /// Overdue → due today → no date → later. Dated groups go by due date; undated ones newest first.
    nonisolated static func sortOpen(_ items: [TodoItem], now: Date, calendar: Calendar = .current) -> [TodoItem] {
        items.filter { !$0.completed }
            .map { (bucket($0, now: now, calendar: calendar), $0) }
            .sorted { a, b in
                if a.0 != b.0 { return a.0 < b.0 }
                if let da = a.1.due, let db = b.1.due, da != db { return da < db }
                if a.0 == .none, a.1.created != b.1.created {
                    return (a.1.created ?? .distantPast) > (b.1.created ?? .distantPast)
                }
                return a.1.title.localizedStandardCompare(b.1.title) == .orderedAscending
            }
            .map(\.1)
    }

    /// The most recently completed tasks, newest first.
    nonisolated static func recentCompleted(_ items: [TodoItem], limit: Int = completedLimit) -> [TodoItem] {
        Array(items.filter(\.completed)
            .sorted { ($0.completionDate ?? .distantPast) > ($1.completionDate ?? .distantPast) }
            .prefix(max(0, limit)))
    }

    /// Open count for the menu bar: three characters at most, so the item's measured width holds.
    nonisolated static func countLabel(_ count: Int) -> String {
        count > 99 ? "99+" : String(max(0, count))
    }

    /// Tasks overdue or due today (drawn in the accent color).
    nonisolated static func dueNowCount(_ items: [TodoItem], now: Date, calendar: Calendar = .current) -> Int {
        items.filter { !$0.completed && bucket($0, now: now, calendar: calendar) <= .today }.count
    }

    /// The chosen list, else the default list, else the first one.
    nonisolated static func resolveList(id: String, lists: [TodoList], defaultID: String?) -> TodoList? {
        lists.first { $0.id == id } ?? lists.first { $0.id == defaultID } ?? lists.first
    }

    /// Short due text: "Today", "Today 3:00 PM", "Yesterday", "Tomorrow", else the date.
    nonisolated static func dueText(_ item: TodoItem, now: Date, calendar: Calendar = .current) -> String? {
        guard let due = item.due else { return nil }
        let time = item.dueHasTime ? " " + due.formatted(date: .omitted, time: .shortened) : ""
        if calendar.isDate(due, inSameDayAs: now) { return String(localized: "Today") + time }
        if let yesterday = calendar.date(byAdding: .day, value: -1, to: now), calendar.isDate(due, inSameDayAs: yesterday) {
            return String(localized: "Yesterday") + time
        }
        if let tomorrow = calendar.date(byAdding: .day, value: 1, to: now), calendar.isDate(due, inSameDayAs: tomorrow) {
            return String(localized: "Tomorrow") + time
        }
        return due.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated)) + time
    }

    /// Trims whitespace/newlines and returns `nil` when a task title is blank.
    nonisolated static func normalizedTitle(_ raw: String) -> String? {
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? nil : trimmed
    }

    /// Trims whitespace/newlines and returns `nil` when notes are nil or blank.
    nonisolated static func normalizedNotes(_ raw: String?) -> String? {
        guard let raw else { return nil }
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? nil : trimmed
    }

    /// Maps EventKit reminder priority (`1...4` high, `5` medium, `6...9` low) to exclamation marks.
    nonisolated static func priorityMarks(_ priority: Int) -> String? {
        TodoPriority.from(rawPriority: priority).marks
    }

    /// Combines a calendar day and optional time-of-day into a due `Date`.
    nonisolated static func combineDue(day: Date, time: Date, hasTime: Bool, calendar: Calendar = .current) -> Date {
        guard hasTime else { return calendar.startOfDay(for: day) }
        var dayParts = calendar.dateComponents([.year, .month, .day], from: day)
        let timeParts = calendar.dateComponents([.hour, .minute], from: time)
        dayParts.hour = timeParts.hour
        dayParts.minute = timeParts.minute
        return calendar.date(from: dayParts) ?? day
    }
}

/// Pure calendar-agenda logic for Apple Reminders (day dots, overdue, scheduled, undated, completed).
enum CalendarReminderLogic {
    struct AgendaReminders: Equatable, Sendable {
        var overdue: [TodoItem] = []
        var byDay: [Date: [TodoItem]] = [:]
        var undated: [TodoItem] = []
        var completed: [TodoItem] = []

        var isEmpty: Bool { overdue.isEmpty && byDay.isEmpty && undated.isEmpty && completed.isEmpty }
    }

    nonisolated static func filterLists(_ items: [TodoItem], hiddenListIDs: Set<String>) -> [TodoItem] {
        guard !hiddenListIDs.isEmpty else { return items }
        return items.filter { $0.listID.isEmpty || !hiddenListIDs.contains($0.listID) }
    }

    /// Distinct list RGB tuples per start-of-day date for open, dated, visible reminders (at most 3 per day).
    nonisolated static func dotColors(for items: [TodoItem], hiddenListIDs: Set<String>,
                                      calendar: Calendar = .current) -> [Date: [(Double, Double, Double)]] {
        var perDay: [Date: [(key: String, rgb: (Double, Double, Double))]] = [:]
        for item in filterLists(items, hiddenListIDs: hiddenListIDs) {
            guard !item.completed, let due = item.due else { continue }
            let day = calendar.startOfDay(for: due)
            let key = item.listID.isEmpty ? "\(item.red),\(item.green),\(item.blue)" : item.listID
            var list = perDay[day] ?? []
            if list.count < 3 && !list.contains(where: { $0.key == key }) {
                list.append((key, (item.red, item.green, item.blue)))
                perDay[day] = list
            }
        }
        return perDay.mapValues { $0.map(\.rgb) }
    }

    /// Combines calendar event dots and reminder dots per day (capped at 3 total, keeping reminder dots visible on busy days).
    nonisolated static func mergeDotColors(events: [Date: [(Double, Double, Double)]],
                                           reminders: [Date: [(Double, Double, Double)]]) -> [Date: [(Double, Double, Double)]] {
        let allDays = Set(events.keys).union(reminders.keys)
        var merged: [Date: [(Double, Double, Double)]] = [:]
        for day in allDays {
            let ev = events[day] ?? []
            let rem = reminders[day] ?? []
            if rem.isEmpty {
                if !ev.isEmpty { merged[day] = Array(ev.prefix(3)) }
            } else if ev.isEmpty {
                merged[day] = Array(rem.prefix(3))
            } else {
                let keptEvents = Array(ev.prefix(2))
                let keptReminders = Array(rem.prefix(max(0, 3 - keptEvents.count)))
                merged[day] = keptEvents + keptReminders
            }
        }
        return merged
    }

    /// Organizes open and completed reminders for the Calendar agenda over `[startDay, startDay + days)`.
    nonisolated static func agenda(open: [TodoItem],
                                   completed: [TodoItem],
                                   from startDay: Date,
                                   days: Int,
                                   selectedSingleDay: Bool,
                                   hiddenListIDs: Set<String>,
                                   showOverdue: Bool,
                                   showUndated: Bool,
                                   showCompleted: Bool,
                                   now: Date,
                                   calendar: Calendar = .current) -> AgendaReminders {
        let visibleOpen = filterLists(open, hiddenListIDs: hiddenListIDs).filter { !$0.completed }
        let start = calendar.startOfDay(for: startDay)
        guard let end = calendar.date(byAdding: .day, value: max(1, days), to: start) else { return AgendaReminders() }

        var result = AgendaReminders()

        if showOverdue && (!selectedSingleDay || calendar.isDate(startDay, inSameDayAs: now)) {
            result.overdue = visibleOpen
                .filter { TodoLogic.bucket($0, now: now, calendar: calendar) == .overdue }
                .sorted { a, b in
                    let da = a.due ?? .distantPast
                    let db = b.due ?? .distantPast
                    if da != db { return da < db }
                    return a.title.localizedStandardCompare(b.title) == .orderedAscending
                }
        }
        let overdueIDs = Set(result.overdue.map(\.id))

        var grouped: [Date: [TodoItem]] = [:]
        for item in visibleOpen where !overdueIDs.contains(item.id) {
            guard let due = item.due, due >= start && due < end else { continue }
            let day = calendar.startOfDay(for: due)
            grouped[day, default: []].append(item)
        }
        result.byDay = grouped.mapValues { list in
            list.sorted { a, b in
                if a.dueHasTime != b.dueHasTime { return !a.dueHasTime }
                if let da = a.due, let db = b.due, da != db { return da < db }
                return a.title.localizedStandardCompare(b.title) == .orderedAscending
            }
        }

        if showUndated && !selectedSingleDay {
            result.undated = visibleOpen
                .filter { $0.due == nil }
                .sorted { a, b in
                    if a.created != b.created {
                        return (a.created ?? .distantPast) > (b.created ?? .distantPast)
                    }
                    return a.title.localizedStandardCompare(b.title) == .orderedAscending
                }
        }

        if showCompleted {
            let visibleCompleted = filterLists(completed, hiddenListIDs: hiddenListIDs).filter(\.completed)
            result.completed = visibleCompleted.filter { item in
                if let due = item.due {
                    return due >= start && due < end
                }
                if let completionDate = item.completionDate {
                    return completionDate >= start && completionDate < end
                }
                return false
            }
            .sorted { a, b in
                let da = a.completionDate ?? .distantPast
                let db = b.completionDate ?? .distantPast
                if da != db { return da > db }
                return a.title.localizedStandardCompare(b.title) == .orderedAscending
            }
        }

        return result
    }
}

// MARK: - Store

/// The To-do module's view of Apple Reminders: one list, open tasks and the last week's completed ones.
/// Access is only asked for when the module is turned on or its panel opens, never at launch. Refreshes on
/// `.EKEventStoreChanged` (no polling); fetches run on EventKit's own queue and publish here on the main actor.
@Observable
@MainActor
final class RemindersStore {
    static let shared = RemindersStore()

    private(set) var access: TodoAccess = .notAsked
    private(set) var lists: [TodoList] = []
    /// Every Reminders list on this Mac (including read-only / shared), used by Calendar filter settings.
    private(set) var allLists: [TodoList] = []
    private(set) var defaultListID: String?
    /// Sorted open tasks of the chosen list.
    private(set) var open: [TodoItem] = []
    /// Recently completed tasks, newest first (at most `TodoLogic.completedLimit`).
    private(set) var completed: [TodoItem] = []
    /// All open reminders across lists for the Calendar agenda & month dots.
    private(set) var calendarOpen: [TodoItem] = []
    /// Recently completed reminders across lists for the Calendar agenda.
    private(set) var calendarCompleted: [TodoItem] = []
    /// The first fetch after access was granted has come back.
    private(set) var loaded = false
    private(set) var errorMessage: String?
    /// Set by ⌘K "Add task…": the panel focuses its field and clears this.
    var wantsAddFocus = false

    @ObservationIgnored private var store: EKEventStore?
    @ObservationIgnored private var observer: NSObjectProtocol?
    @ObservationIgnored private var generation = 0
    @ObservationIgnored private var started = false
    @ObservationIgnored private var requesting = false

    private init() {}

    /// Running under `swift test` (the test bundle is loaded): the store stays empty and never asks.
    nonisolated static let isTestProcess = Bundle.allBundles.contains { $0.bundlePath.hasSuffix(".xctest") }
        || ["xctest", "swiftpm-testing-helper"].contains(ProcessInfo.processInfo.processName)

    var selectedList: TodoList? {
        TodoLogic.resolveList(id: AppSettings.shared.todo.listID, lists: lists, defaultID: defaultListID)
    }

    var dueNowCount: Int { TodoLogic.dueNowCount(open, now: Date()) }

    /// From views (label, tile): picks up existing access once, without ever prompting. Safe in a body.
    func ensureStarted() {
        guard !started else { return }
        started = true
        Task { @MainActor in self.activate(requestAccess: false) }
    }

    /// Reads the current permission; asks for it only when `requestAccess` (module turned on, panel opened).
    func activate(requestAccess: Bool) {
        started = true
        guard !Self.isTestProcess else { return }   // tests never touch the real Reminders store
        let status = TodoAccess.from(EKEventStore.authorizationStatus(for: .reminder))
        if status == .granted {
            access = .granted
            startObserving()
            reload()
            return
        }
        access = status
        guard status == .notAsked, requestAccess, !requesting else { return }
        requesting = true
        let asking = EKEventStore()
        Self.requestFullAccess(asking) { [weak self] granted in
            Task { @MainActor in
                guard let self else { return }
                self.requesting = false
                // A fresh store after the grant: one made before it may keep seeing nothing.
                self.store = nil
                self.activate(requestAccess: false)
                if !granted { self.access = TodoAccess.from(EKEventStore.authorizationStatus(for: .reminder)) }
            }
        }
    }

    /// Fetches lists, open tasks and the last week's completed tasks of the chosen list.
    func reload() {
        guard !Self.isTestProcess else { return }
        let status = TodoAccess.from(EKEventStore.authorizationStatus(for: .reminder))
        guard status == .granted else { access = status; return }
        access = .granted
        let store = eventStore()
        let rawLists = store.calendars(for: .reminder)
        allLists = rawLists
            .map(Self.list(from:))
            .sorted { $0.title.localizedStandardCompare($1.title) == .orderedAscending }
        lists = rawLists
            .filter(\.allowsContentModifications)
            .map(Self.list(from:))
            .sorted { $0.title.localizedStandardCompare($1.title) == .orderedAscending }
        defaultListID = store.defaultCalendarForNewReminders()?.calendarIdentifier
        let wantsCalendar = AppSettings.shared.clock.showRemindersInAgenda
        generation += 1
        let current = generation
        let since = Calendar.current.date(byAdding: .day, value: -TodoLogic.completedDays, to: Date())

        if let list = selectedList, let calendar = store.calendar(withIdentifier: list.id) {
            let openPredicate = store.predicateForIncompleteReminders(withDueDateStarting: nil, ending: nil, calendars: [calendar])
            let donePredicate = store.predicateForCompletedReminders(withCompletionDateStarting: since, ending: nil, calendars: [calendar])
            Self.fetch(store, openPredicate) { [weak self] items in
                Task { @MainActor in
                    guard let self, self.generation == current else { return }
                    self.open = TodoLogic.sortOpen(items, now: Date())
                    self.loaded = true
                }
            }
            Self.fetch(store, donePredicate) { [weak self] items in
                Task { @MainActor in
                    guard let self, self.generation == current else { return }
                    self.completed = TodoLogic.recentCompleted(items)
                }
            }
        } else {
            open = []; completed = []
            if !wantsCalendar { loaded = true }
        }

        if wantsCalendar {
            let allOpenPredicate = store.predicateForIncompleteReminders(withDueDateStarting: nil, ending: nil, calendars: nil)
            let allDonePredicate = store.predicateForCompletedReminders(withCompletionDateStarting: since, ending: nil, calendars: nil)
            Self.fetch(store, allOpenPredicate) { [weak self] items in
                Task { @MainActor in
                    guard let self, self.generation == current else { return }
                    self.calendarOpen = TodoLogic.sortOpen(items, now: Date())
                    self.loaded = true
                }
            }
            Self.fetch(store, allDonePredicate) { [weak self] items in
                Task { @MainActor in
                    guard let self, self.generation == current else { return }
                    self.calendarCompleted = TodoLogic.recentCompleted(items, limit: 50)
                }
            }
        } else {
            calendarOpen = []; calendarCompleted = []
        }
    }

    // MARK: Editing

    func add(title: String, due: Date? = nil, dueHasTime: Bool = false, listID: String? = nil,
             notes: String? = nil, priority: Int = 0) {
        let text = title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty, access == .granted else { return }
        let store = eventStore()
        let resolvedList: TodoList? = {
            if let listID, !listID.isEmpty, let match = lists.first(where: { $0.id == listID }) {
                return match
            }
            return selectedList ?? lists.first
        }()
        guard let targetCalendar = resolvedList.flatMap({ store.calendar(withIdentifier: $0.id) })
                ?? store.defaultCalendarForNewReminders() else {
            errorMessage = String(localized: "Pick a Reminders list in Settings first.")
            return
        }
        let cleanNotes = TodoLogic.normalizedNotes(notes)
        let reminder = EKReminder(eventStore: store)
        reminder.title = text
        reminder.notes = cleanNotes
        reminder.priority = priority
        reminder.calendar = targetCalendar
        if let due {
            let comps: Set<Calendar.Component> = dueHasTime ? [.year, .month, .day, .hour, .minute] : [.year, .month, .day]
            reminder.dueDateComponents = Calendar.current.dateComponents(comps, from: due)
        }
        do {
            try store.save(reminder, commit: true)
            errorMessage = nil
            let info = Self.list(from: targetCalendar)
            let item = TodoItem(id: reminder.calendarItemIdentifier, title: text, due: due, dueHasTime: dueHasTime,
                                created: Date(), listID: info.id, listTitle: info.title,
                                red: info.red, green: info.green, blue: info.blue,
                                notes: cleanNotes, priority: priority)
            let now = Date()
            if info.id == selectedList?.id {
                open = TodoLogic.sortOpen(open + [item], now: now)
            }
            if AppSettings.shared.clock.showRemindersInAgenda {
                calendarOpen = TodoLogic.sortOpen(calendarOpen + [item], now: now)
            }
        } catch {
            errorMessage = String(localized: "Couldn't add that to Reminders.")
        }
    }

    func setDue(_ item: TodoItem, due: Date?, hasTime: Bool = false) {
        guard let reminder = reminder(item.id) else { return reload() }
        if let due {
            let comps: Set<Calendar.Component> = hasTime ? [.year, .month, .day, .hour, .minute] : [.year, .month, .day]
            reminder.dueDateComponents = Calendar.current.dateComponents(comps, from: due)
        } else {
            reminder.dueDateComponents = nil
        }
        do {
            try eventStore().save(reminder, commit: true)
            errorMessage = nil
            var changed = item
            changed.due = due
            changed.dueHasTime = due != nil && hasTime
            let now = Date()
            if open.contains(where: { $0.id == item.id }) {
                open = TodoLogic.sortOpen(open.map { $0.id == item.id ? changed : $0 }, now: now)
            }
            if calendarOpen.contains(where: { $0.id == item.id }) {
                calendarOpen = TodoLogic.sortOpen(calendarOpen.map { $0.id == item.id ? changed : $0 }, now: now)
            }
        } catch {
            errorMessage = String(localized: "Couldn't update that reminder.")
        }
    }

    func update(_ item: TodoItem, title: String, notes: String?, due: Date?, dueHasTime: Bool, priority: Int) {
        guard let cleanTitle = TodoLogic.normalizedTitle(title) else { return }
        guard let reminder = reminder(item.id) else { return reload() }
        let cleanNotes = TodoLogic.normalizedNotes(notes)
        reminder.title = cleanTitle
        reminder.notes = cleanNotes
        reminder.priority = priority
        if let due {
            let comps: Set<Calendar.Component> = dueHasTime ? [.year, .month, .day, .hour, .minute] : [.year, .month, .day]
            reminder.dueDateComponents = Calendar.current.dateComponents(comps, from: due)
        } else {
            reminder.dueDateComponents = nil
        }
        do {
            try eventStore().save(reminder, commit: true)
            errorMessage = nil
            var changed = item
            changed.title = cleanTitle
            changed.notes = cleanNotes
            changed.due = due
            changed.dueHasTime = due != nil && dueHasTime
            changed.priority = priority
            let now = Date()
            if open.contains(where: { $0.id == item.id }) {
                open = TodoLogic.sortOpen(open.map { $0.id == item.id ? changed : $0 }, now: now)
            }
            if completed.contains(where: { $0.id == item.id }) {
                completed = completed.map { $0.id == item.id ? changed : $0 }
            }
            if calendarOpen.contains(where: { $0.id == item.id }) {
                calendarOpen = TodoLogic.sortOpen(calendarOpen.map { $0.id == item.id ? changed : $0 }, now: now)
            }
            if calendarCompleted.contains(where: { $0.id == item.id }) {
                calendarCompleted = calendarCompleted.map { $0.id == item.id ? changed : $0 }
            }
        } catch {
            errorMessage = String(localized: "Couldn't update that reminder.")
        }
    }

    func setCompleted(_ item: TodoItem, _ done: Bool) {
        guard let reminder = reminder(item.id) else { return reload() }
        reminder.isCompleted = done
        do {
            try eventStore().save(reminder, commit: true)
            errorMessage = nil
            var changed = item
            changed.completed = done
            changed.completionDate = done ? Date() : nil
            let now = Date()
            let belongsToSelectedList = item.listID.isEmpty || item.listID == selectedList?.id
            open.removeAll { $0.id == item.id }
            completed.removeAll { $0.id == item.id }
            calendarOpen.removeAll { $0.id == item.id }
            calendarCompleted.removeAll { $0.id == item.id }
            if done {
                if belongsToSelectedList {
                    completed = TodoLogic.recentCompleted([changed] + completed)
                }
                if AppSettings.shared.clock.showRemindersInAgenda {
                    calendarCompleted = TodoLogic.recentCompleted([changed] + calendarCompleted, limit: 50)
                }
            } else {
                if belongsToSelectedList {
                    open = TodoLogic.sortOpen(open + [changed], now: now)
                }
                if AppSettings.shared.clock.showRemindersInAgenda {
                    calendarOpen = TodoLogic.sortOpen(calendarOpen + [changed], now: now)
                }
            }
        } catch {
            errorMessage = String(localized: "Couldn't update that reminder.")
        }
    }

    func delete(_ item: TodoItem) {
        guard let reminder = reminder(item.id) else { return reload() }
        do {
            try eventStore().remove(reminder, commit: true)
            errorMessage = nil
            open.removeAll { $0.id == item.id }
            completed.removeAll { $0.id == item.id }
            calendarOpen.removeAll { $0.id == item.id }
            calendarCompleted.removeAll { $0.id == item.id }
        } catch {
            errorMessage = String(localized: "Couldn't delete that reminder.")
        }
    }

    static func openRemindersApp() {
        if let app = NSWorkspace.shared.urlForApplication(withBundleIdentifier: "com.apple.reminders") {
            NSWorkspace.shared.openApplication(at: app, configuration: NSWorkspace.OpenConfiguration())
        }
    }

    /// System Settings › Privacy & Security › Reminders.
    static func openPrivacySettings() {
        if let url = URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_Reminders") {
            NSWorkspace.shared.open(url)
        }
    }

    // MARK: Private

    private func eventStore() -> EKEventStore {
        if let store { return store }
        let made = EKEventStore()
        store = made
        return made
    }

    private func reminder(_ id: String) -> EKReminder? {
        guard access == .granted else { return nil }
        return eventStore().calendarItem(withIdentifier: id) as? EKReminder
    }

    private func startObserving() {
        guard observer == nil else { return }
        let store = eventStore()
        observer = NotificationCenter.default.addObserver(forName: .EKEventStoreChanged, object: store, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated {
                guard let self, AppSettings.shared.isEnabled(.todo) || AppSettings.shared.clock.showRemindersInAgenda else { return }
                self.reload()
            }
        }
    }

    private static func list(from calendar: EKCalendar) -> TodoList {
        var list = TodoList(id: calendar.calendarIdentifier, title: calendar.title)
        if let color = NSColor(cgColor: calendar.cgColor)?.usingColorSpace(.sRGB) {
            list.red = Double(color.redComponent)
            list.green = Double(color.greenComponent)
            list.blue = Double(color.blueComponent)
        }
        return list
    }

    // Nonisolated so EventKit's completion closures aren't main-actor closures: they run on its own queue.

    nonisolated private static func fetch(_ store: EKEventStore, _ predicate: NSPredicate,
                                          completion: @escaping @Sendable ([TodoItem]) -> Void) {
        store.fetchReminders(matching: predicate) { reminders in
            let items = (reminders ?? []).map { r in
                var red = 1.0, green = 0.58, blue = 0.0
                if let cg = r.calendar?.cgColor, let color = NSColor(cgColor: cg)?.usingColorSpace(.sRGB) {
                    red = Double(color.redComponent)
                    green = Double(color.greenComponent)
                    blue = Double(color.blueComponent)
                }
                return TodoLogic.item(id: r.calendarItemIdentifier,
                                      title: r.title,
                                      dueComponents: r.dueDateComponents,
                                      completed: r.isCompleted,
                                      completionDate: r.completionDate,
                                      created: r.creationDate,
                                      listID: r.calendar?.calendarIdentifier ?? "",
                                      listTitle: r.calendar?.title ?? "",
                                      red: red, green: green, blue: blue,
                                      notes: r.notes,
                                      priority: r.priority)
            }
            completion(items)
        }
    }

    nonisolated private static func requestFullAccess(_ store: EKEventStore, completion: @escaping @Sendable (Bool) -> Void) {
        store.requestFullAccessToReminders { granted, _ in completion(granted) }
    }
}
