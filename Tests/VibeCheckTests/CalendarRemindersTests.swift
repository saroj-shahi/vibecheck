import Foundation
import Testing
@testable import VibeCheck

struct CalendarRemindersTests {
    private static var calendar: Calendar {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(identifier: "UTC")!
        return c
    }
    private let cal = CalendarRemindersTests.calendar

    private func date(_ y: Int, _ m: Int, _ d: Int, _ h: Int = 0, _ min: Int = 0) -> Date {
        cal.date(from: DateComponents(year: y, month: m, day: d, hour: h, minute: min))!
    }

    private func reminder(_ id: String,
                          due: Date? = nil,
                          hasTime: Bool = false,
                          completed: Bool = false,
                          completionDate: Date? = nil,
                          created: Date? = nil,
                          listID: String = "l1",
                          listTitle: String = "Personal",
                          rgb: (Double, Double, Double) = (1.0, 0.5, 0.0)) -> TodoItem {
        TodoItem(
            id: id,
            title: id,
            due: due,
            dueHasTime: hasTime,
            completed: completed,
            completionDate: completionDate,
            created: created,
            listID: listID,
            listTitle: listTitle,
            red: rgb.0,
            green: rgb.1,
            blue: rgb.2
        )
    }

    @Test func dotColorsCollectDistinctVisibleListColorsMaxThree() {
        let day = date(2026, 12, 15)
        let items = [
            reminder("r1", due: day, listID: "l1", rgb: (1, 0, 0)),
            reminder("r1b", due: day, listID: "l1", rgb: (1, 0, 0)), // duplicate list
            reminder("r2", due: day, listID: "l2", rgb: (0, 1, 0)),
            reminder("r3", due: day, listID: "l3", rgb: (0, 0, 1)),
            reminder("r4", due: day, listID: "l4", rgb: (1, 1, 0)), // capped at 3
            reminder("hidden", due: day, listID: "hidden", rgb: (0.5, 0.5, 0.5)),
            reminder("done", due: day, completed: true, completionDate: day, listID: "l5", rgb: (0.2, 0.2, 0.2)),
            reminder("undated", due: nil, listID: "l6", rgb: (0.9, 0.9, 0.9)),
        ]
        let dots = CalendarReminderLogic.dotColors(for: items, hiddenListIDs: ["hidden"], calendar: cal)
        let dayDots = dots[day] ?? []
        #expect(dayDots.count == 3)
        #expect(dayDots[0] == (1, 0, 0))
        #expect(dayDots[1] == (0, 1, 0))
        #expect(dayDots[2] == (0, 0, 1))
    }

    @Test func mergeDotColorsKeepsReminderVisibilityOnBusyEventDays() throws {
        let day = date(2026, 12, 15)
        let eventOnlyDay = date(2026, 12, 16)
        let events: [Date: [(Double, Double, Double)]] = [
            day: [(0.1, 0.1, 0.1), (0.2, 0.2, 0.2), (0.3, 0.3, 0.3)],
            eventOnlyDay: [(0.4, 0.4, 0.4), (0.5, 0.5, 0.5), (0.6, 0.6, 0.6)],
        ]
        let reminders: [Date: [(Double, Double, Double)]] = [
            day: [(1.0, 0.0, 0.0), (0.0, 1.0, 0.0)],
        ]
        let merged = CalendarReminderLogic.mergeDotColors(events: events, reminders: reminders)
        let mergedDay = try #require(merged[day])
        #expect(mergedDay.count == 3)
        #expect(mergedDay[0] == (0.1, 0.1, 0.1))
        #expect(mergedDay[1] == (0.2, 0.2, 0.2))
        #expect(mergedDay[2] == (1.0, 0.0, 0.0))
        #expect(merged[eventOnlyDay]?.count == 3)
    }

    @Test func agendaGroupsOverdueByDayUndatedAndCompletedRespectingFilters() {
        let now = date(2026, 12, 15, 14, 0)
        let todayStart = date(2026, 12, 15)
        let tomorrow = date(2026, 12, 16)
        let items = [
            reminder("overdue-yesterday", due: date(2026, 12, 14)),
            reminder("overdue-earlier-today", due: date(2026, 12, 15, 9, 0), hasTime: true),
            reminder("today-untimed", due: todayStart),
            reminder("today-timed", due: date(2026, 12, 15, 17, 0), hasTime: true),
            reminder("tomorrow-task", due: tomorrow),
            reminder("hidden-task", due: todayStart, listID: "secret"),
            reminder("undated-old", created: date(2026, 12, 1)),
            reminder("undated-new", created: date(2026, 12, 10)),
        ]
        let completed = [
            reminder("done-today", due: todayStart, completed: true, completionDate: date(2026, 12, 15, 11, 0)),
            reminder("done-undated-today", due: nil, completed: true, completionDate: date(2026, 12, 15, 12, 0)),
            reminder("done-old", due: date(2026, 12, 10), completed: true, completionDate: date(2026, 12, 10)),
        ]

        let full = CalendarReminderLogic.agenda(
            open: items,
            completed: completed,
            from: now,
            days: 7,
            selectedSingleDay: false,
            hiddenListIDs: ["secret"],
            showOverdue: true,
            showUndated: true,
            showCompleted: true,
            now: now,
            calendar: cal
        )
        #expect(full.overdue.map(\.id) == ["overdue-yesterday", "overdue-earlier-today"])
        #expect(full.byDay[todayStart]?.map(\.id) == ["today-untimed", "today-timed"])
        #expect(full.byDay[tomorrow]?.map(\.id) == ["tomorrow-task"])
        #expect(full.undated.map(\.id) == ["undated-new", "undated-old"])
        #expect(full.completed.map(\.id) == ["done-undated-today", "done-today"])

        // Future single-day selection hides overdue & undated.
        let singleFuture = CalendarReminderLogic.agenda(
            open: items,
            completed: completed,
            from: tomorrow,
            days: 1,
            selectedSingleDay: true,
            hiddenListIDs: ["secret"],
            showOverdue: true,
            showUndated: true,
            showCompleted: false,
            now: now,
            calendar: cal
        )
        #expect(singleFuture.overdue.isEmpty)
        #expect(singleFuture.undated.isEmpty)
        #expect(singleFuture.completed.isEmpty)
        #expect(singleFuture.byDay[tomorrow]?.map(\.id) == ["tomorrow-task"])
    }

    @Test @MainActor func clockGroupPersistsReminderOptionsAndBackupKeysMatch() {
        let suite = "CalendarRemindersTests.\(UUID().uuidString)"
        let defaults = UserDefaults(suiteName: suite)!
        defer { defaults.removePersistentDomain(forName: suite) }

        let group = ClockGroup(defaults: defaults)
        #expect(group.showReminderDotsInCalendar == true)
        #expect(group.showOverdueRemindersInAgenda == true)
        #expect(group.showUndatedRemindersInAgenda == false)
        #expect(group.showCompletedRemindersInAgenda == false)
        #expect(group.hiddenReminderListIDs.isEmpty)

        group.showReminderDotsInCalendar = false
        group.showOverdueRemindersInAgenda = false
        group.showUndatedRemindersInAgenda = true
        group.showCompletedRemindersInAgenda = true
        group.hiddenReminderListIDs = ["list-a"]

        let reloaded = ClockGroup(defaults: defaults)
        #expect(reloaded.showReminderDotsInCalendar == false)
        #expect(reloaded.showOverdueRemindersInAgenda == false)
        #expect(reloaded.showUndatedRemindersInAgenda == true)
        #expect(reloaded.showCompletedRemindersInAgenda == true)
        #expect(reloaded.hiddenReminderListIDs == ["list-a"])

        for key in [
            "clockShowReminderDotsInCalendar",
            "clockShowOverdueRemindersInAgenda",
            "clockShowUndatedRemindersInAgenda",
            "clockShowCompletedRemindersInAgenda",
        ] {
            #expect(SettingsBackup.keys.contains(key))
        }
        #expect(!SettingsBackup.keys.contains("clockHiddenReminderListIDs"))

        let hits = SettingsSearchIndex.search("reminder dots")
        #expect(hits.contains { $0.id == "clock.reminders" && $0.clockTab == .calendar })
        let overdueHits = SettingsSearchIndex.search("overdue")
        #expect(overdueHits.contains { $0.id == "clock.reminders" && $0.clockTab == .calendar })
    }
}
