import AppKit
import SwiftUI

struct ClockPanel: View {
    @Environment(AppSettings.self) private var settings
    @Environment(SystemStats.self) private var stats
    @Environment(\.deckShowsBack) private var showsBack
    private var ticker: ClockTicker { .shared }
    private var calendarStore: CalendarStore { .shared }
    private var remindersStore: RemindersStore { .shared }
    /// Time travel offset in minutes (−720…+720). 0 means live "Now".
    @State private var travelMinutes = 0
    @State private var selectedDate: Date?
    @State private var hoveredEventID: String?
    @State private var expandedEventID: String?
    @State private var expandedReminderID: String?
    @State private var confirmingDeleteReminderID: String?
    @State private var showAddReminder = false
    @State private var newReminderTitle = ""
    @State private var newReminderDue: CalendarQuickDue = .selectedOrToday
    @State private var newReminderListID = ""
    @FocusState private var addReminderFocused: Bool
    @State private var returnKey = TodoReturnKey()
    @State private var compactClocks = false
    /// Active calendar view mode when Nepali Calendar is enabled.
    @State private var showingNepaliCalendar = false
    @State private var showDateConverter = false
    @State private var viewedBSMonth: BSDate = {
        let bs = NepaliCalendar.from(adDate: Date()) ?? BSDate(year: 2083, month: 1, day: 1)
        return BSDate(year: bs.year, month: bs.month, day: 1)
    }()
    /// Measured section heights so DeckRoot still knows the natural total height when auto-sizing.
    @State private var topHeight: CGFloat = 0
    @State private var agendaHeaderHeight: CGFloat = 0
    @State private var agendaBodyHeight: CGFloat = 0
    @State private var bottomHeight: CGFloat = 0

    var body: some View {
        let now = ticker.now
        let _ = NepaliCalendarUpdater.shared.revision
        let displayDate = TimeTravel.targetDate(from: now, offsetMinutes: travelMinutes)
        let calEnabled = settings.clock.showCalendarEvents
        let remindersEnabled = settings.clock.showRemindersInAgenda
        let nepaliEnabled = settings.clock.nepaliCalendarEnabled
        let nepaliActive = nepaliEnabled && showingNepaliCalendar
        let showNepaliHolidaysSection = nepaliActive && settings.clock.showNepaliHolidays
        let monthHolidays: [ResolvedNepaliHoliday] = showNepaliHolidaysSection
            ? NepaliHolidays.eventsInMonth(year: viewedBSMonth.year, month: viewedBSMonth.month)
            : []
        let hasMiddleSection = calEnabled || remindersEnabled || showNepaliHolidaysSection
        let visibleEvents: [CalendarEvent] = calEnabled && calendarStore.access == .granted
            ? CalendarLogic.filter(calendarStore.events,
                                   hiddenCalendarIDs: settings.clock.hiddenCalendarIDs,
                                   showAllDay: settings.clock.showAllDayEvents,
                                   hidePastToday: settings.clock.hidePastEventsToday,
                                   now: now)
            : []
        let eventDotTuples = calEnabled && calendarStore.access == .granted
            ? CalendarLogic.dotColors(for: visibleEvents)
            : [:]
        let reminderDotTuples = remindersEnabled && settings.clock.showReminderDotsInCalendar && remindersStore.access == .granted
            ? CalendarReminderLogic.dotColors(for: remindersStore.calendarOpen,
                                              hiddenListIDs: settings.clock.hiddenReminderListIDs)
            : [:]
        let dots = CalendarReminderLogic.mergeDotColors(events: eventDotTuples, reminders: reminderDotTuples)
            .mapValues { list in list.map { Color(red: $0.0, green: $0.1, blue: $0.2) } }
        let hoveredDays: Set<Date> = {
            guard let hoveredEventID, let ev = visibleEvents.first(where: { $0.id == hoveredEventID }) else { return [] }
            return Set(ev.spannedDays())
        }()

        // Natural total height for auto-sizing the panel when no custom height is set.
        let naturalTotal = topHeight
            + (hasMiddleSection ? agendaHeaderHeight + agendaBodyHeight + 20 : 0)
            + bottomHeight
            + (showsBack ? 12 : 28)

        VStack(alignment: .leading, spacing: 0) {
            // Pinned top: optional standalone header + sticky Month Calendar (+ optional BS/AD bar & Converter).
            VStack(alignment: .leading, spacing: 10) {
                if !showsBack { PanelHeader(module: .clock) }

                if nepaliEnabled {
                    nepaliToolbar(now: now)
                }

                if nepaliActive {
                    NepaliMonthCalendar(
                        today: now,
                        script: settings.clock.nepaliScript,
                        showHolidays: settings.clock.showNepaliHolidays,
                        selectedDate: $selectedDate,
                        viewedMonth: $viewedBSMonth,
                        eventDots: dots,
                        highlightedDays: hoveredDays,
                        onMonthChange: { month in
                            if settings.clock.showCalendarEvents {
                                calendarStore.ensureMonthLoaded(month)
                            }
                        },
                        optionsMenu: { calendarOptionsMenu(now: now, nepaliActive: nepaliActive) }
                    )
                } else {
                    MonthCalendar(today: now,
                                  showWeekNumbers: settings.clock.showWeekNumbersInCalendar,
                                  nepaliScript: nepaliEnabled ? settings.clock.nepaliScript : nil,
                                  selectedDate: $selectedDate,
                                  eventDots: dots,
                                  highlightedDays: hoveredDays,
                                  onMonthChange: { month in
                                      if settings.clock.showCalendarEvents {
                                          calendarStore.ensureMonthLoaded(month)
                                      }
                                  },
                                  optionsMenu: { calendarOptionsMenu(now: now, nepaliActive: nepaliActive) })
                }

                if nepaliEnabled && showDateConverter {
                    NepaliDateConverterView(today: now, script: settings.clock.nepaliScript) {
                        withAnimation(.easeOut(duration: 0.15)) { showDateConverter = false }
                    }
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, showsBack ? 0 : 16)
            .padding(.bottom, 10)
            .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { topHeight = $0 }

            // Middle: ONLY the events / Nepali holidays section scrolls while the calendar stays pinned above.
            if hasMiddleSection {
                Divider().padding(.horizontal, 16)

                if calEnabled || remindersEnabled {
                    calendarAgendaHeader(now: now, events: visibleEvents, calEnabled: calEnabled, remindersEnabled: remindersEnabled)
                        .padding(.horizontal, 16)
                        .padding(.top, 10)
                        .padding(.bottom, 6)
                        .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { agendaHeaderHeight = $0 }
                } else {
                    nepaliHolidaysHeader(count: monthHolidays.count)
                        .padding(.horizontal, 16)
                        .padding(.top, 10)
                        .padding(.bottom, 6)
                        .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { agendaHeaderHeight = $0 }
                }

                ScrollView(.vertical) {
                    VStack(alignment: .leading, spacing: 10) {
                        if showNepaliHolidaysSection {
                            if calEnabled || remindersEnabled {
                                nepaliHolidaysHeader(count: monthHolidays.count)
                            }
                            NepaliHolidaysListView(
                                items: monthHolidays,
                                today: now,
                                script: settings.clock.nepaliScript,
                                onSelectDate: { day in
                                    selectedDate = day
                                }
                            )
                            if calEnabled || remindersEnabled {
                                Divider()
                            }
                        }
                        if calEnabled || remindersEnabled {
                            calendarAgendaBody(now: now, events: visibleEvents, calEnabled: calEnabled, remindersEnabled: remindersEnabled)
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.bottom, 8)
                    .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { agendaBodyHeight = $0 }
                }
                .scrollBounceBehavior(.basedOnSize)
                .scrollIndicators(.automatic)
                .frame(minHeight: 72, maxHeight: .infinity)
            }

            // Pinned bottom: World clocks + Time Travel + standard footer.
            VStack(alignment: .leading, spacing: 12) {
                if !settings.clock.worldClocks.isEmpty {
                    Divider()
                    worldClocksSection(now: now, displayDate: displayDate)
                }
                Divider()
                HStack {
                    Text("Up \(Fmt.uptime(stats.uptime))")
                        .font(.caption).foregroundStyle(.secondary)
                    Spacer()
                    Button {
                        NSWorkspace.shared.open(URL(string: "https://buymeacoffee.com/sarojshahi")!)
                    } label: { Label("Support", systemImage: "heart") }
                        .help("Support VibeCheck: Buy Me a Coffee")
                    Button {
                        (NSApp.delegate as? AppDelegate)?.showSettings()
                    } label: { Image(systemName: "gearshape") }
                        .help("Settings")
                    Button {
                        NSApp.terminate(nil)
                    } label: { Image(systemName: "power") }
                        .help("Quit VibeCheck")
                }
                .buttonStyle(.borderless)
            }
            .padding(.horizontal, 16)
            .padding(.top, 6)
            .padding(.bottom, 10)
            .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { bottomHeight = $0 }
        }
        .frame(width: Deck.width)
        .frame(maxHeight: .infinity, alignment: .top)
        .preference(key: DeckHeightKey.self, value: naturalTotal)
        .onAppear {
            settings.clock.isPanelOpen = true
            showingNepaliCalendar = settings.clock.nepaliCalendarEnabled && settings.clock.nepaliCalendarDefaultView
            if let bs = NepaliCalendar.from(adDate: ticker.now) {
                viewedBSMonth = BSDate(year: bs.year, month: bs.month, day: 1)
            }
            if settings.clock.showCalendarEvents {
                calendarStore.activate(requestAccess: false)
            }
            if settings.clock.showRemindersInAgenda {
                remindersStore.activate(requestAccess: false)
            }
        }
        .onDisappear {
            settings.clock.isPanelOpen = false
            travelMinutes = 0
            hoveredEventID = nil
            showDateConverter = false
            showAddReminder = false
            expandedReminderID = nil
            confirmingDeleteReminderID = nil
            returnKey.remove()
        }
        .onChange(of: settings.clock.showRemindersInAgenda) { _, enabled in
            if enabled {
                remindersStore.activate(requestAccess: true)
            } else {
                showAddReminder = false
                expandedReminderID = nil
                confirmingDeleteReminderID = nil
            }
        }
        .onChange(of: addReminderFocused) { _, focused in
            if focused {
                returnKey.install(
                    onReturn: { submitNewReminder(now: ticker.now); return true },
                    onEscape: {
                        if !newReminderTitle.isEmpty {
                            newReminderTitle = ""
                        } else {
                            withAnimation(.easeOut(duration: 0.15)) { showAddReminder = false }
                        }
                        return true
                    }
                )
            } else {
                returnKey.remove()
            }
        }
        .onChange(of: settings.clock.nepaliCalendarEnabled) { _, enabled in
            if enabled {
                showingNepaliCalendar = settings.clock.nepaliCalendarDefaultView
            } else {
                showingNepaliCalendar = false
                showDateConverter = false
            }
        }
    }

    // MARK: - Nepali Calendar Toolbar & Header

    private func nepaliToolbar(now: Date) -> some View {
        HStack(spacing: 6) {
            Picker("Calendar system", selection: $showingNepaliCalendar) {
                Text("BS").tag(true)
                Text("AD").tag(false)
            }
            .pickerStyle(.segmented)
            .labelsHidden()
            .controlSize(.small)
            .frame(width: 78)

            if showingNepaliCalendar {
                Button {
                    settings.clock.nepaliScript = settings.clock.nepaliScript == .devanagari ? .english : .devanagari
                } label: {
                    Text(settings.clock.nepaliScript.shortBadge)
                        .font(.caption2.weight(.semibold))
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2.5)
                        .background(RoundedRectangle(cornerRadius: 5, style: .continuous).fill(.quaternary.opacity(0.7)))
                }
                .buttonStyle(.plain)
                .help("Switch between Devanagari and English script")
            }

            Spacer()

            Button {
                withAnimation(.easeOut(duration: 0.15)) {
                    showDateConverter.toggle()
                }
            } label: {
                HStack(spacing: 3) {
                    Image(systemName: "arrow.left.arrow.right")
                        .font(.system(size: 9.5, weight: .semibold))
                    Text("Convert")
                        .font(.caption2.weight(.medium))
                }
                .padding(.horizontal, 7)
                .padding(.vertical, 3)
                .background(
                    RoundedRectangle(cornerRadius: 5, style: .continuous)
                        .fill(showDateConverter ? Color.accentColor.opacity(0.18) : Color.secondary.opacity(0.12))
                )
                .foregroundStyle(showDateConverter ? Color.accentColor : .secondary)
            }
            .buttonStyle(.plain)
            .help("Convert dates between BS and AD")
        }
    }

    private func nepaliHolidaysHeader(count: Int) -> some View {
        HStack(spacing: 6) {
            SectionTitle(text: settings.clock.nepaliScript == .devanagari ? "चाडपर्व र बिदा" : "Nepal Holidays")
            if count > 0 {
                Text(NepaliCalendar.formatNumber(count, script: settings.clock.nepaliScript))
                    .font(.caption2.weight(.semibold).monospacedDigit())
                    .foregroundStyle(.secondary)
                    .padding(.horizontal, 5)
                    .padding(.vertical, 1)
                    .background(Capsule().fill(.quaternary))
            }
            Spacer()
        }
    }

    // MARK: - Calendar Options & Agenda

    private func calendarOptionsMenu(now: Date, nepaliActive: Bool) -> AnyView {
        @Bindable var settings = settings
        return AnyView(
            Menu {
                Toggle("Calendar Events", isOn: $settings.clock.showCalendarEvents)
                Toggle("Apple Reminders", isOn: $settings.clock.showRemindersInAgenda)
                if !nepaliActive {
                    Toggle("Week Numbers", isOn: $settings.clock.showWeekNumbersInCalendar)
                }
                if settings.clock.showCalendarEvents {
                    Divider()
                    Menu("Upcoming Range") {
                        ForEach([1, 3, 7, 14], id: \.self) { days in
                            Button {
                                settings.clock.calendarDaysAhead = days
                            } label: {
                                let title = days == 1 ? String(localized: "Today only") : String(localized: "Next \(String(days)) days")
                                if settings.clock.calendarDaysAhead == days {
                                    Label(title, systemImage: "checkmark")
                                } else {
                                    Text(title)
                                }
                            }
                        }
                    }
                    Toggle("All-Day Events", isOn: $settings.clock.showAllDayEvents)
                    Toggle("Hide Past Events Today", isOn: $settings.clock.hidePastEventsToday)
                    Toggle("Location & Meeting Link", isOn: $settings.clock.showEventPlace)
                }
                if settings.clock.showRemindersInAgenda {
                    Divider()
                    Toggle("Reminder Dots on Calendar", isOn: $settings.clock.showReminderDotsInCalendar)
                    Toggle("Overdue Reminders", isOn: $settings.clock.showOverdueRemindersInAgenda)
                    Toggle("Undated Reminders", isOn: $settings.clock.showUndatedRemindersInAgenda)
                    Toggle("Completed Reminders", isOn: $settings.clock.showCompletedRemindersInAgenda)
                }
                Divider()
                if settings.clock.showRemindersInAgenda && remindersStore.access == .granted {
                    Button("New Reminder…") {
                        openAddReminderBar()
                    }
                }
                Button("Open Apple Calendar") {
                    CalendarDateHelper.openCalendarApp(at: selectedDate ?? now)
                }
                Button("Open Reminders") {
                    RemindersStore.openRemindersApp()
                }
                Divider()
                Button("Calendar Settings…") {
                    SettingsRouter.shared.clockTab = .calendar
                    SettingsRouter.shared.open(.module(.clock))
                    (NSApp.delegate as? AppDelegate)?.showSettings()
                }
            } label: {
                Image(systemName: "slider.horizontal.3")
                    .font(.system(size: 11, weight: .semibold))
                    .frame(width: 26, height: 24)
                    .contentShape(Rectangle())
                    .background(
                        Capsule()
                            .fill(.primary.opacity(0.06))
                            .overlay(Capsule().strokeBorder(.primary.opacity(0.12), lineWidth: 0.75))
                    )
            }
            .menuStyle(.borderlessButton)
            .menuIndicator(.hidden)
            .fixedSize()
            .help("Calendar options")
            .accessibilityLabel("Calendar options")
        )
    }

    private func openAddReminderBar() {
        newReminderDue = .selectedOrToday
        if newReminderListID.isEmpty {
            newReminderListID = remindersStore.selectedList?.id ?? remindersStore.lists.first?.id ?? ""
        }
        withAnimation(.easeOut(duration: 0.15)) {
            showAddReminder = true
        }
        DispatchQueue.main.async {
            addReminderFocused = true
        }
    }

    private func submitNewReminder(now: Date) {
        let trimmed = newReminderTitle.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return }
        let due = newReminderDue.date(selectedDate: selectedDate, now: now)
        let targetListID = newReminderListID.isEmpty ? nil : newReminderListID
        newReminderTitle = ""
        remindersStore.add(title: trimmed, due: due, listID: targetListID)
    }

    private func calendarAgendaHeader(now: Date, events: [CalendarEvent], calEnabled: Bool, remindersEnabled: Bool) -> some View {
        HStack(spacing: 6) {
            let title: LocalizedStringKey = {
                if selectedDate != nil {
                    return calEnabled ? "Schedule" : "Reminders"
                }
                return calEnabled ? "Upcoming" : "Reminders"
            }()
            SectionTitle(text: title)
            Spacer()
            if calEnabled,
               calendarStore.access == .granted,
               let joinable = CalendarLogic.nextJoinableCall(in: events, now: now, lookaheadMinutes: 15),
               let link = joinable.videoCall {
                Button {
                    NSWorkspace.shared.open(link.url)
                } label: {
                    HStack(spacing: 4) {
                        Image(systemName: link.service.symbol).font(.system(size: 9.5, weight: .semibold))
                        Text("Join \(link.service.title)").font(.caption2.weight(.semibold))
                    }
                    .padding(.horizontal, 7)
                    .padding(.vertical, 3)
                    .background(Capsule().fill(Color.accentColor))
                    .foregroundStyle(Color.white)
                }
                .buttonStyle(.plain)
                .help("Join \(joinable.title)")
            }
            if remindersEnabled && remindersStore.access == .granted {
                Button {
                    if showAddReminder {
                        withAnimation(.easeOut(duration: 0.15)) {
                            showAddReminder = false
                            addReminderFocused = false
                        }
                    } else {
                        openAddReminderBar()
                    }
                } label: {
                    Image(systemName: showAddReminder ? "xmark" : "plus")
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(showAddReminder ? Color.accentColor : .secondary)
                        .frame(width: 20, height: 20)
                        .background(Circle().fill(.primary.opacity(showAddReminder ? 0.12 : 0.06)))
                }
                .buttonStyle(.plain)
                .help(showAddReminder ? "Close add reminder" : "Add reminder")
                .accessibilityLabel(showAddReminder ? "Close add reminder" : "Add reminder")
            }
        }
    }

    @ViewBuilder
    private func calendarAgendaBody(now: Date, events: [CalendarEvent], calEnabled: Bool, remindersEnabled: Bool) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            if calEnabled && calendarStore.access != .granted {
                switch calendarStore.access {
                case .notAsked:
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Connect Apple Calendar to see upcoming events and one-click video call links here.")
                            .font(.caption).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
                        Button("Connect Calendar") { calendarStore.activate(requestAccess: true) }
                            .controlSize(.small)
                    }
                case .denied, .writeOnly, .restricted:
                    VStack(alignment: .leading, spacing: 6) {
                        Text(calendarStore.access == .restricted
                             ? "Calendar access is restricted on this Mac."
                             : "VibeCheck isn't allowed to read Calendars. Turn it on in System Settings › Privacy & Security › Calendars.")
                            .font(.caption).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
                        if calendarStore.access != .restricted {
                            Button("Open Privacy Settings") { CalendarStore.openPrivacySettings() }
                                .controlSize(.small)
                        }
                    }
                case .granted:
                    EmptyView()
                }
            }

            if remindersEnabled && remindersStore.access != .granted {
                switch remindersStore.access {
                case .notAsked:
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Connect Apple Reminders to view and check off reminders alongside your schedule.")
                            .font(.caption).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
                        Button("Connect Reminders") { remindersStore.activate(requestAccess: true) }
                            .controlSize(.small)
                    }
                case .denied, .writeOnly, .restricted:
                    VStack(alignment: .leading, spacing: 6) {
                        Text(remindersStore.access == .restricted
                             ? "Reminders access is restricted on this Mac."
                             : "VibeCheck isn't allowed to read Reminders. Turn it on in System Settings › Privacy & Security › Reminders.")
                            .font(.caption).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
                        if remindersStore.access != .restricted {
                            Button("Open Privacy Settings") { RemindersStore.openPrivacySettings() }
                                .controlSize(.small)
                        }
                    }
                case .granted:
                    EmptyView()
                }
            }

            if remindersEnabled && remindersStore.access == .granted && showAddReminder {
                addReminderBar(now: now)
            }

            let calReady = calEnabled && calendarStore.access == .granted
            let remReady = remindersEnabled && remindersStore.access == .granted
            if calReady || remReady {
                let startDay = selectedDate ?? now
                let spanDays = selectedDate == nil ? settings.clock.calendarDaysAhead : 1
                let groups = calReady ? CalendarLogic.groupByDay(events, from: startDay, days: spanDays) : []
                let agendaReminders = remReady
                    ? CalendarReminderLogic.agenda(
                        open: remindersStore.calendarOpen,
                        completed: remindersStore.calendarCompleted,
                        from: startDay,
                        days: spanDays,
                        selectedSingleDay: selectedDate != nil,
                        hiddenListIDs: settings.clock.hiddenReminderListIDs,
                        showOverdue: settings.clock.showOverdueRemindersInAgenda,
                        showUndated: settings.clock.showUndatedRemindersInAgenda,
                        showCompleted: settings.clock.showCompletedRemindersInAgenda,
                        now: now
                    )
                    : CalendarReminderLogic.AgendaReminders()
                let stillLoading = (calReady && !calendarStore.loaded) && (remReady ? !remindersStore.loaded : true)
                    || (remReady && !remindersStore.loaded && !calReady)

                if stillLoading && groups.isEmpty && agendaReminders.isEmpty {
                    ProgressView().controlSize(.small).frame(maxWidth: .infinity)
                } else if groups.isEmpty && agendaReminders.isEmpty {
                    if !showAddReminder {
                        Text(emptyAgendaMessage(calReady: calReady, remReady: remReady))
                            .font(.callout).foregroundStyle(.secondary)
                    }
                } else {
                    let showListBadge = remindersStore.allLists.count > 1
                    let dayMap = Dictionary(uniqueKeysWithValues: groups.map { ($0.day, $0.events) })
                    let allDays = Set(dayMap.keys).union(agendaReminders.byDay.keys).sorted()

                    VStack(alignment: .leading, spacing: 8) {
                        if !agendaReminders.overdue.isEmpty {
                            VStack(alignment: .leading, spacing: 3) {
                                HStack(spacing: 5) {
                                    Text("Overdue")
                                        .font(.caption.weight(.semibold))
                                        .foregroundStyle(.orange)
                                    Text("\(agendaReminders.overdue.count)")
                                        .font(.caption2.weight(.semibold).monospacedDigit())
                                        .foregroundStyle(.orange)
                                        .padding(.horizontal, 5)
                                        .padding(.vertical, 1)
                                        .background(Capsule().fill(Color.orange.opacity(0.14)))
                                }
                                ForEach(agendaReminders.overdue.prefix(12)) { item in
                                    reminderRow(item, now: now, showListBadge: showListBadge)
                                }
                                if agendaReminders.overdue.count > 12 {
                                    Text("+\(agendaReminders.overdue.count - 12) more")
                                        .font(.caption2).foregroundStyle(.tertiary).padding(.leading, 10)
                                }
                            }
                        }

                        ForEach(allDays, id: \.self) { day in
                            let dayEvents = dayMap[day] ?? []
                            let dayReminders = agendaReminders.byDay[day] ?? []
                            VStack(alignment: .leading, spacing: 3) {
                                Text(CalendarLogic.dayHeader(day, today: now))
                                    .font(.caption.weight(.semibold))
                                    .foregroundStyle(.secondary)
                                ForEach(dayEvents.prefix(12)) { event in
                                    CalendarEventRow(
                                        event: event,
                                        now: now,
                                        expanded: expandedEventID == event.id,
                                        worldClocks: settings.clock.worldClocks,
                                        showPlace: settings.clock.showEventPlace,
                                        onToggleExpand: {
                                            withAnimation(.easeOut(duration: 0.15)) {
                                                expandedEventID = expandedEventID == event.id ? nil : event.id
                                            }
                                        },
                                        onHoverChange: { hovering in
                                            hoveredEventID = hovering ? event.id : (hoveredEventID == event.id ? nil : hoveredEventID)
                                        }
                                    )
                                }
                                if dayEvents.count > 12 {
                                    Text("+\(dayEvents.count - 12) more")
                                        .font(.caption2).foregroundStyle(.tertiary).padding(.leading, 10)
                                }
                                ForEach(dayReminders.prefix(12)) { item in
                                    reminderRow(item, now: now, showListBadge: showListBadge)
                                }
                                if dayReminders.count > 12 {
                                    Text("+\(dayReminders.count - 12) more")
                                        .font(.caption2).foregroundStyle(.tertiary).padding(.leading, 10)
                                }
                            }
                        }

                        if !agendaReminders.undated.isEmpty {
                            VStack(alignment: .leading, spacing: 3) {
                                Text("No Due Date")
                                    .font(.caption.weight(.semibold))
                                    .foregroundStyle(.secondary)
                                ForEach(agendaReminders.undated.prefix(12)) { item in
                                    reminderRow(item, now: now, showListBadge: showListBadge)
                                }
                                if agendaReminders.undated.count > 12 {
                                    Text("+\(agendaReminders.undated.count - 12) more")
                                        .font(.caption2).foregroundStyle(.tertiary).padding(.leading, 10)
                                }
                            }
                        }

                        if !agendaReminders.completed.isEmpty {
                            VStack(alignment: .leading, spacing: 3) {
                                Text("Completed")
                                    .font(.caption.weight(.semibold))
                                    .foregroundStyle(.secondary)
                                ForEach(agendaReminders.completed.prefix(8)) { item in
                                    reminderRow(item, now: now, showListBadge: showListBadge)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    private func emptyAgendaMessage(calReady: Bool, remReady: Bool) -> String {
        if selectedDate != nil {
            if calReady && remReady { return String(localized: "No events or reminders on this day.") }
            return remReady && !calReady ? String(localized: "No reminders on this day.") : String(localized: "No events on this day.")
        }
        let days = settings.clock.calendarDaysAhead
        if calReady && remReady { return String(localized: "No events or reminders in the next \(String(days)) days.") }
        if remReady && !calReady { return String(localized: "No upcoming reminders.") }
        return String(localized: "No events in the next \(String(days)) days.")
    }

    private func addReminderBar(now: Date) -> some View {
        let selectedList = remindersStore.lists.first(where: { $0.id == newReminderListID })
            ?? remindersStore.selectedList
            ?? remindersStore.lists.first
        return VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 6) {
                Image(systemName: "plus").font(.system(size: 11, weight: .semibold)).foregroundStyle(.secondary)
                TextField("Add reminder…", text: $newReminderTitle)
                    .textFieldStyle(.plain)
                    .font(.callout)
                    .focused($addReminderFocused)
                    .onSubmit { submitNewReminder(now: now) }
                if !newReminderTitle.trimmingCharacters(in: .whitespaces).isEmpty {
                    Button { submitNewReminder(now: now) } label: { KeyCap(text: "↩") }
                        .buttonStyle(.plain)
                        .help("Add reminder")
                }
            }
            HStack(spacing: 6) {
                Menu {
                    ForEach(CalendarQuickDue.allCases) { option in
                        Button {
                            newReminderDue = option
                        } label: {
                            let label = option.title(selectedDate: selectedDate)
                            if option == newReminderDue { Label(label, systemImage: "checkmark") } else { Text(label) }
                        }
                    }
                } label: {
                    HStack(spacing: 3) {
                        Image(systemName: "calendar").font(.system(size: 10))
                        Text(newReminderDue.shortTitle(selectedDate: selectedDate)).font(.caption2.weight(.medium))
                    }
                    .padding(.horizontal, 6)
                    .padding(.vertical, 2)
                    .background(Capsule().fill(Color.accentColor.opacity(0.14)))
                    .foregroundStyle(Color.accentColor)
                }
                .menuStyle(.borderlessButton)
                .menuIndicator(.hidden)
                .fixedSize()

                if remindersStore.lists.count > 1, let selectedList {
                    Menu {
                        ForEach(remindersStore.lists) { list in
                            Button {
                                newReminderListID = list.id
                            } label: {
                                if list.id == selectedList.id { Label(list.title, systemImage: "checkmark") } else { Text(list.title) }
                            }
                        }
                    } label: {
                        HStack(spacing: 4) {
                            Circle()
                                .fill(Color(red: selectedList.red, green: selectedList.green, blue: selectedList.blue))
                                .frame(width: 6, height: 6)
                            Text(selectedList.title).font(.caption2.weight(.medium)).lineLimit(1)
                        }
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2)
                        .background(Capsule().fill(.quaternary.opacity(0.7)))
                        .foregroundStyle(.secondary)
                    }
                    .menuStyle(.borderlessButton)
                    .menuIndicator(.hidden)
                    .fixedSize()
                }
                Spacer()
                Button("Cancel") {
                    withAnimation(.easeOut(duration: 0.15)) {
                        showAddReminder = false
                        addReminderFocused = false
                    }
                }
                .buttonStyle(.borderless)
                .font(.caption2)
                .foregroundStyle(.secondary)
            }
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 7)
        .background(RoundedRectangle(cornerRadius: 8, style: .continuous).fill(.quaternary.opacity(0.6)))
    }

    private func reminderRow(_ item: TodoItem, now: Date, showListBadge: Bool) -> some View {
        AgendaReminderRow(
            item: item,
            now: now,
            showListBadge: showListBadge,
            expanded: expandedReminderID == item.id,
            confirmingDelete: confirmingDeleteReminderID == item.id,
            onToggle: { remindersStore.setCompleted(item, !item.completed) },
            onToggleExpand: {
                withAnimation(.easeOut(duration: 0.15)) {
                    expandedReminderID = expandedReminderID == item.id ? nil : item.id
                    confirmingDeleteReminderID = nil
                }
            },
            onReschedule: { due in
                remindersStore.setDue(item, due: due, hasTime: false)
            },
            onDelete: {
                if confirmingDeleteReminderID == item.id {
                    confirmingDeleteReminderID = nil
                    expandedReminderID = nil
                    remindersStore.delete(item)
                } else {
                    confirmingDeleteReminderID = item.id
                }
            },
            onCancelDelete: {
                if confirmingDeleteReminderID == item.id {
                    confirmingDeleteReminderID = nil
                }
            }
        )
    }

    // MARK: - World Clocks

    @ViewBuilder
    private func worldClocksSection(now: Date, displayDate: Date) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 6) {
                SectionTitle(text: "World clocks")
                Spacer()
                if travelMinutes != 0 {
                    Button {
                        withAnimation(.easeOut(duration: 0.15)) { travelMinutes = 0 }
                    } label: {
                        HStack(spacing: 3) {
                            Text(TimeTravel.offsetLabel(minutes: travelMinutes))
                                .font(.caption2.weight(.semibold).monospacedDigit())
                            Image(systemName: "arrow.uturn.backward")
                                .font(.system(size: 9, weight: .semibold))
                        }
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2)
                        .background(Capsule().fill(Color.accentColor.opacity(0.16)))
                        .foregroundStyle(Color.accentColor)
                    }
                    .buttonStyle(.plain)
                    .help("Reset time travel to now")
                }
                if settings.clock.worldClocks.count > 3 {
                    Button {
                        withAnimation(.easeOut(duration: 0.15)) { compactClocks.toggle() }
                    } label: {
                        Image(systemName: compactClocks ? "rectangle.expand.vertical" : "rectangle.compress.vertical")
                            .font(.system(size: 11))
                            .foregroundStyle(.secondary)
                    }
                    .buttonStyle(.borderless)
                    .help(compactClocks ? "Expand world clocks" : "Compact world clocks")
                }
            }

            if compactClocks {
                compactWorldClockGrid(at: displayDate)
            } else {
                VStack(spacing: 4) {
                    ForEach(settings.clock.worldClocks) { clock in
                        WorldClockRow(clock: clock, now: displayDate) {
                            togglePin(clock)
                        }
                    }
                }
            }

            TimeTravelBar(minutes: $travelMinutes, now: now)
        }
    }

    private func compactWorldClockGrid(at date: Date) -> some View {
        LazyVGrid(columns: [GridItem(.flexible(), spacing: 6), GridItem(.flexible(), spacing: 6)], spacing: 6) {
            ForEach(settings.clock.worldClocks) { clock in
                HStack(spacing: 4) {
                    Image(systemName: clock.isDaytime(at: date) ? "sun.max.fill" : "moon.fill")
                        .font(.system(size: 10))
                        .foregroundStyle(clock.isDaytime(at: date) ? .yellow : .indigo)
                    Text(clock.name).font(.caption).lineLimit(1)
                    Spacer(minLength: 2)
                    Text(clock.formattedTime(at: date))
                        .font(.caption.weight(.semibold).monospacedDigit())
                }
                .padding(.horizontal, 8)
                .padding(.vertical, 5)
                .background(RoundedRectangle(cornerRadius: 7, style: .continuous).fill(.quaternary.opacity(0.5)))
                .contentShape(Rectangle())
                .onTapGesture { copyToPasteboard(clock.formattedTime(at: date)) }
                .help("Click to copy \(clock.name) time")
            }
        }
    }

    private func togglePin(_ clock: WorldClock) {
        guard let idx = settings.clock.worldClocks.firstIndex(where: { $0.id == clock.id }) else { return }
        settings.clock.worldClocks[idx].showInMenuBar.toggle()
    }
}

// MARK: - Event Row & Details

private struct CalendarEventRow: View {
    let event: CalendarEvent
    let now: Date
    let expanded: Bool
    let worldClocks: [WorldClock]
    var showPlace = true
    let onToggleExpand: () -> Void
    let onHoverChange: (Bool) -> Void
    @State private var hovering = false

    private var color: Color { Color(red: event.red, green: event.green, blue: event.blue) }

    var body: some View {
        let active = event.isHappening(at: now)
        let past = event.isPast(at: now)
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .center, spacing: 8) {
                RoundedRectangle(cornerRadius: 1.5)
                    .fill(color)
                    .frame(width: 3, height: hasPlaceLine ? 36 : 24)

                VStack(alignment: .leading, spacing: 1) {
                    Text(event.title)
                        .font(.callout.weight(active ? .semibold : .regular))
                        .lineLimit(expanded ? 3 : 1)
                    HStack(spacing: 5) {
                        Text(timeLabel)
                            .font(.caption.weight(active ? .medium : .regular).monospacedDigit())
                            .foregroundStyle(active ? .primary : .secondary)
                        if active || event.startsSoon(at: now, withinMinutes: 60) {
                            Text("· \(CalendarLogic.countdownText(for: event, now: now))")
                                .font(.caption.weight(active ? .medium : .regular).monospacedDigit())
                                .foregroundStyle(active ? .primary : .secondary)
                        }
                    }
                    if showPlace && !expanded {
                        placeLine
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)

                if let link = event.videoCall {
                    Button {
                        NSWorkspace.shared.open(link.url)
                    } label: {
                        HStack(spacing: 3) {
                            Image(systemName: link.service.symbol).font(.system(size: 9.5, weight: .semibold))
                            Text("Join").font(.caption2.weight(.semibold))
                        }
                        .padding(.horizontal, 7)
                        .padding(.vertical, 3)
                        .background(Capsule().fill(active || event.startsSoon(at: now, withinMinutes: 15)
                                                   ? Color.accentColor : Color.secondary.opacity(0.18)))
                        .foregroundStyle(active || event.startsSoon(at: now, withinMinutes: 15) ? Color.white : Color.primary)
                    }
                    .buttonStyle(.plain)
                    .help("Join \(link.service.title)")
                }
            }
            .contentShape(Rectangle())
            .onTapGesture(perform: onToggleExpand)

            if expanded {
                VStack(alignment: .leading, spacing: 5) {
                    if !event.calendarTitle.isEmpty {
                        Label(event.calendarTitle, systemImage: "calendar")
                            .font(.caption).foregroundStyle(.secondary)
                    }
                    if let place = CalendarLogic.placeText(for: event) {
                        Label(place, systemImage: "mappin.and.ellipse")
                            .font(.caption).foregroundStyle(.secondary).lineLimit(3)
                            .textSelection(.enabled)
                    }
                    if let link = CalendarLogic.meetingLink(for: event) {
                        Button { NSWorkspace.shared.open(link) } label: {
                            Label(CalendarLogic.linkLabel(link, maxLength: 60), systemImage: "link")
                                .font(.caption).lineLimit(1)
                        }
                        .buttonStyle(.link)
                        .help(link.absoluteString)
                    }
                    if !event.attendeeNames.isEmpty {
                        let shown = event.attendeeNames.prefix(4).joined(separator: ", ")
                        let suffix = event.attendeeNames.count > 4 ? " +\(event.attendeeNames.count - 4)" : ""
                        Label("\(shown)\(suffix)", systemImage: "person.2")
                            .font(.caption).foregroundStyle(.secondary).lineLimit(2)
                    }
                    if !event.isAllDay && !worldClocks.isEmpty {
                        HStack(spacing: 8) {
                            ForEach(worldClocks.prefix(3)) { clock in
                                Text("\(clock.menuBarTag) \(clock.formattedTime(at: event.startDate))")
                                    .font(.caption2.monospacedDigit())
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }
                    if let notes = event.notes?.trimmingCharacters(in: .whitespacesAndNewlines), !notes.isEmpty {
                        Text(notes)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                            .lineLimit(4)
                    }
                    HStack(spacing: 8) {
                        Button("Open in Calendar") {
                            CalendarDateHelper.openCalendarApp(at: event.startDate)
                        }
                        .controlSize(.mini)
                        if let link = CalendarLogic.meetingLink(for: event) {
                            Button("Copy Link") {
                                copyToPasteboard(link.absoluteString)
                            }
                            .controlSize(.mini)
                        }
                    }
                    .padding(.top, 2)
                }
                .padding(.leading, 11)
                .padding(.bottom, 2)
            }
        }
        .opacity(past ? 0.55 : 1)
        .padding(.horizontal, 6)
        .padding(.vertical, 4)
        .background(RoundedRectangle(cornerRadius: 7, style: .continuous)
            .fill(active ? AnyShapeStyle(Color.accentColor.opacity(0.10))
                  : (hovering || expanded) ? AnyShapeStyle(.quaternary.opacity(0.55)) : AnyShapeStyle(.clear)))
        .onHover { isHovering in
            hovering = isHovering
            onHoverChange(isHovering)
        }
        .contextMenu {
            if let link = event.videoCall {
                Button("Join \(link.service.title)") { NSWorkspace.shared.open(link.url) }
                Button("Copy Meeting Link") { copyToPasteboard(link.url.absoluteString) }
                Divider()
            }
            if event.videoCall == nil, let link = CalendarLogic.meetingLink(for: event) {
                Button("Open Link") { NSWorkspace.shared.open(link) }
                Button("Copy Link") { copyToPasteboard(link.absoluteString) }
                Divider()
            }
            Button("Open in Calendar") { CalendarDateHelper.openCalendarApp(at: event.startDate) }
            Button("Copy Title") { copyToPasteboard(event.title) }
            if let place = CalendarLogic.placeText(for: event) {
                Button("Copy Location") { copyToPasteboard(place) }
            }
        }
    }

    private var hasPlaceLine: Bool {
        showPlace && !expanded && (CalendarLogic.placeText(for: event) != nil || CalendarLogic.meetingLink(for: event) != nil)
    }

    /// Collapsed row's second line: room / location, else the meeting link.
    @ViewBuilder
    private var placeLine: some View {
        if let place = CalendarLogic.placeText(for: event) {
            Label(place, systemImage: "mappin.and.ellipse")
                .font(.caption2)
                .foregroundStyle(.secondary)
                .lineLimit(1)
                .truncationMode(.tail)
                .help(place)
        } else if let link = CalendarLogic.meetingLink(for: event) {
            Label(CalendarLogic.linkLabel(link, maxLength: 40), systemImage: "link")
                .font(.caption2)
                .foregroundStyle(.secondary)
                .lineLimit(1)
                .help(link.absoluteString)
        }
    }

    private var timeLabel: String {
        if event.isAllDay { return String(localized: "All day") }
        let start = event.startDate.formatted(date: .omitted, time: .shortened)
        let end = event.endDate.formatted(date: .omitted, time: .shortened)
        return "\(start) – \(end)"
    }
}

private enum CalendarQuickDue: String, CaseIterable, Identifiable {
    case selectedOrToday, tomorrow, nextWeek, none
    var id: String { rawValue }

    func title(selectedDate: Date?, calendar: Calendar = .current) -> String {
        switch self {
        case .selectedOrToday:
            if let selectedDate, !calendar.isDateInToday(selectedDate) {
                return selectedDate.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated))
            }
            return String(localized: "Today")
        case .tomorrow: return String(localized: "Tomorrow")
        case .nextWeek: return String(localized: "Next week")
        case .none: return String(localized: "No due date")
        }
    }

    func shortTitle(selectedDate: Date?, calendar: Calendar = .current) -> String {
        switch self {
        case .selectedOrToday:
            if let selectedDate, !calendar.isDateInToday(selectedDate) {
                return selectedDate.formatted(.dateTime.day().month(.abbreviated))
            }
            return String(localized: "Today")
        case .tomorrow: return String(localized: "Tmrw")
        case .nextWeek: return String(localized: "+7d")
        case .none: return String(localized: "None")
        }
    }

    func date(selectedDate: Date?, now: Date, calendar: Calendar = .current) -> Date? {
        let base = calendar.startOfDay(for: now)
        switch self {
        case .selectedOrToday:
            return selectedDate.map { calendar.startOfDay(for: $0) } ?? base
        case .tomorrow:
            return calendar.date(byAdding: .day, value: 1, to: base)
        case .nextWeek:
            return calendar.date(byAdding: .day, value: 7, to: base)
        case .none:
            return nil
        }
    }
}

private struct AgendaReminderRow: View {
    let item: TodoItem
    let now: Date
    let showListBadge: Bool
    let expanded: Bool
    let confirmingDelete: Bool
    let onToggle: () -> Void
    let onToggleExpand: () -> Void
    let onReschedule: (Date?) -> Void
    let onDelete: () -> Void
    let onCancelDelete: () -> Void
    @State private var hovering = false

    private var listColor: Color { Color(red: item.red, green: item.green, blue: item.blue) }

    var body: some View {
        let overdue = !item.completed && TodoLogic.bucket(item, now: now) == .overdue
        let dueLabel = TodoLogic.dueText(item, now: now)
        VStack(alignment: .leading, spacing: 5) {
            HStack(alignment: .center, spacing: 8) {
                Button(action: onToggle) {
                    Image(systemName: item.completed ? "checkmark.circle.fill" : "circle")
                        .font(.system(size: 13.5))
                        .foregroundStyle(item.completed ? .secondary : listColor)
                }
                .buttonStyle(.plain)
                .help(item.completed ? "Mark as not done" : "Mark as done")
                .accessibilityLabel(item.completed ? "Mark \(item.title) as not done" : "Mark \(item.title) as done")

                VStack(alignment: .leading, spacing: 1) {
                    Text(item.title)
                        .font(.callout)
                        .strikethrough(item.completed)
                        .foregroundStyle(item.completed ? .secondary : .primary)
                        .lineLimit(expanded ? 3 : 1)
                    if !expanded, dueLabel != nil || (showListBadge && !item.listTitle.isEmpty) {
                        HStack(spacing: 4) {
                            if let dueLabel {
                                Text(dueLabel)
                                    .font(.caption2)
                                    .foregroundStyle(overdue ? Color.orange : .secondary)
                            }
                            if showListBadge && !item.listTitle.isEmpty {
                                if dueLabel != nil {
                                    Text("·").font(.caption2).foregroundStyle(.tertiary)
                                }
                                Text(item.listTitle)
                                    .font(.caption2)
                                    .foregroundStyle(.tertiary)
                                    .lineLimit(1)
                            }
                        }
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .contentShape(Rectangle())
                .onTapGesture(perform: onToggleExpand)
            }

            if expanded {
                VStack(alignment: .leading, spacing: 5) {
                    if !item.listTitle.isEmpty {
                        HStack(spacing: 5) {
                            Circle().fill(listColor).frame(width: 6, height: 6)
                            Text(item.listTitle).font(.caption).foregroundStyle(.secondary)
                        }
                    }
                    if let dueLabel {
                        Label(dueLabel, systemImage: "calendar")
                            .font(.caption)
                            .foregroundStyle(overdue ? Color.orange : .secondary)
                    }
                    if let notes = item.notes?.trimmingCharacters(in: .whitespacesAndNewlines), !notes.isEmpty {
                        Text(notes)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                            .lineLimit(4)
                    }
                    HStack(spacing: 8) {
                        Menu("Reschedule") {
                            rescheduleMenuItems
                        }
                        .controlSize(.mini)
                        Button("Open in Reminders") {
                            RemindersStore.openRemindersApp()
                        }
                        .controlSize(.mini)
                        Spacer()
                        Button(confirmingDelete ? "Confirm Delete" : "Delete", role: .destructive, action: onDelete)
                            .controlSize(.mini)
                            .foregroundStyle(confirmingDelete ? .red : .secondary)
                    }
                    .padding(.top, 2)
                }
                .padding(.leading, 22)
                .padding(.bottom, 2)
            }
        }
        .opacity(item.completed ? 0.6 : 1)
        .padding(.horizontal, 6)
        .padding(.vertical, 3)
        .background(
            RoundedRectangle(cornerRadius: 7, style: .continuous)
                .fill((hovering || expanded) ? AnyShapeStyle(.quaternary.opacity(0.55)) : AnyShapeStyle(.clear))
        )
        .onHover { isHovering in
            hovering = isHovering
            if !isHovering { onCancelDelete() }
        }
        .contextMenu {
            Button(item.completed ? "Mark as Not Done" : "Mark as Done", action: onToggle)
            Menu("Reschedule") {
                rescheduleMenuItems
            }
            Button("Copy Title") { copyToPasteboard(item.title) }
            Button("Open in Reminders") { RemindersStore.openRemindersApp() }
            Divider()
            Button("Delete", role: .destructive, action: onDelete)
        }
    }

    @ViewBuilder
    private var rescheduleMenuItems: some View {
        let startToday = Calendar.current.startOfDay(for: now)
        Button("Today") { onReschedule(startToday) }
        if let tomorrow = Calendar.current.date(byAdding: .day, value: 1, to: startToday) {
            Button("Tomorrow") { onReschedule(tomorrow) }
        }
        if let nextWeek = Calendar.current.date(byAdding: .day, value: 7, to: startToday) {
            Button("Next week") { onReschedule(nextWeek) }
        }
        if item.due != nil {
            Divider()
            Button("Clear Due Date") { onReschedule(nil) }
        }
    }
}

// MARK: - World Clock Row & Time Travel

struct WorldClockRow: View {
    let clock: WorldClock
    let now: Date
    var onTogglePin: (() -> Void)? = nil
    @State private var hovering = false
    @State private var copied = false

    var body: some View {
        HStack(spacing: 8) {
            Image(systemName: clock.isDaytime(at: now) ? "sun.max.fill" : "moon.fill")
                .foregroundStyle(clock.isDaytime(at: now) ? .yellow : .indigo)
                .frame(width: 18)
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 4) {
                    Text(clock.name).font(.callout).lineLimit(1)
                    if clock.showInMenuBar {
                        Image(systemName: "pin.fill")
                            .font(.system(size: 8))
                            .foregroundStyle(.tertiary)
                            .help("Shown in menu bar")
                    }
                }
                Text(copied ? String(localized: "Copied") : clock.relativeDescription(at: now))
                    .font(.caption)
                    .foregroundStyle(copied ? Color.accentColor : .secondary)
            }
            Spacer()
            Text(clock.formattedTime(at: now))
                .font(.title3.monospacedDigit())
        }
        .padding(.horizontal, 6)
        .padding(.vertical, 4)
        .background(RoundedRectangle(cornerRadius: 7, style: .continuous).fill(hovering ? AnyShapeStyle(.quaternary.opacity(0.55)) : AnyShapeStyle(.clear)))
        .contentShape(Rectangle())
        .onHover { hovering = $0 }
        .onTapGesture { copyTime() }
        .help("Click to copy time")
        .contextMenu {
            Button("Copy Time") { copyTime() }
            Button("Copy ISO 8601") { copyToPasteboard(clock.iso8601String(at: now)); flashCopied() }
            if let onTogglePin {
                Divider()
                Button(clock.showInMenuBar ? "Remove from Menu Bar" : "Show in Menu Bar", action: onTogglePin)
            }
        }
    }

    private func copyTime() {
        copyToPasteboard("\(clock.name): \(clock.formattedTime(at: now))")
        flashCopied()
    }

    private func flashCopied() {
        copied = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { copied = false }
    }
}

private func copyToPasteboard(_ text: String) {
    let pb = NSPasteboard.general
    pb.clearContents()
    pb.setString(text, forType: .string)
}

/// Scrubbable ±12h Time Travel bar. Snaps to whole hours normally, or 15-minute steps while holding ⌥,
/// with subtle haptic detents at each hour mark.
struct TimeTravelBar: View {
    @Binding var minutes: Int
    let now: Date
    @State private var lastHourDetent: Int = 0

    var body: some View {
        let shifted = TimeTravel.targetDate(from: now, offsetMinutes: minutes)
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 6) {
                Image(systemName: "clock.arrow.2.circlepath")
                    .font(.system(size: 11))
                    .foregroundStyle(minutes == 0 ? AnyShapeStyle(.tertiary) : AnyShapeStyle(Color.accentColor))
                Slider(
                    value: Binding(
                        get: { Double(minutes) },
                        set: { raw in
                            let fine = NSEvent.modifierFlags.contains(.option)
                            let snapped = TimeTravel.snap(raw, fine: fine)
                            if snapped != minutes {
                                let hour = snapped / 60
                                if snapped % 60 == 0 && hour != lastHourDetent {
                                    lastHourDetent = hour
                                    NSHapticFeedbackManager.defaultPerformer.perform(.alignment, performanceTime: .default)
                                }
                                minutes = snapped
                            }
                        }
                    ),
                    in: Double(TimeTravel.rangeMinutes.lowerBound)...Double(TimeTravel.rangeMinutes.upperBound)
                )
                .controlSize(.small)
                .help("Drag to preview world clocks (±12h). Hold ⌥ for 15-minute steps.")
                .accessibilityLabel("Time travel")
                .accessibilityValue(TimeTravel.offsetLabel(minutes: minutes))

                Text(minutes == 0 ? String(localized: "Now") : shifted.formatted(date: .omitted, time: .shortened))
                    .font(.caption.monospacedDigit())
                    .foregroundStyle(minutes == 0 ? .secondary : .primary)
                    .frame(width: 54, alignment: .trailing)
            }
        }
        .padding(.top, 2)
    }
}

/// Month grid with today highlighted, optional week numbers, faded adjacent-month dates, event dots, and day selection.
/// Click the month title to jump back to today; ⌥-click arrows to step by year.
struct MonthCalendar: View {
    let today: Date
    var showWeekNumbers: Bool = false
    /// When set (Nepali Calendar enabled), shows the BS month span under the header and BS sub-dates in each cell.
    var nepaliScript: NepaliScript? = nil
    @Binding var selectedDate: Date?
    /// Start-of-day dates that have calendar events (value = dot colors, max 3 drawn).
    var eventDots: [Date: [Color]] = [:]
    /// Start-of-day dates to softly highlight (e.g. hovered multi-day event).
    var highlightedDays: Set<Date> = []
    var onMonthChange: ((Date) -> Void)? = nil
    var optionsMenu: (() -> AnyView)? = nil

    @State private var monthOffset = 0
    private let calendar = Calendar.current

    var body: some View {
        let shown = calendar.date(byAdding: .month, value: monthOffset, to: today) ?? today
        let month = calendar.dateInterval(of: .month, for: shown)!
        let leading = (calendar.component(.weekday, from: month.start) - calendar.firstWeekday + 7) % 7
        let dayCount = calendar.range(of: .day, in: .month, for: shown)?.count ?? 30
        let totalCells = ((leading + dayCount + 6) / 7) * 7
        let rowCount = totalCells / 7
        let todayStart = calendar.startOfDay(for: today)
        let selectedStart = selectedDate.map { calendar.startOfDay(for: $0) }
        let bsSubtitle = nepaliScript.map { NepaliCalendar.bsMonthRangeTitle(for: shown, script: $0, calendar: calendar) }

        VStack(spacing: 8) {
            HStack(alignment: .center, spacing: 8) {
                Button {
                    monthOffset = 0
                    selectedDate = nil
                } label: {
                    VStack(alignment: .leading, spacing: 1) {
                        Text(shown.formatted(.dateTime.month(.wide).year()))
                            .font(.system(size: 16, weight: .bold))
                        if let bsSubtitle, !bsSubtitle.isEmpty {
                            Text(bsSubtitle)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }
                }
                .buttonStyle(.plain)
                .help(monthOffset == 0 && selectedDate == nil ? "Current month" : "Jump back to today")

                Spacer()

                if monthOffset != 0 || selectedDate != nil {
                    Button("Today") {
                        monthOffset = 0
                        selectedDate = nil
                    }
                    .font(.caption.weight(.medium))
                    .buttonStyle(.borderless)
                }

                CalendarNavPill(
                    onPrevious: { stepYears in monthOffset -= stepYears ? 12 : 1 },
                    onNext: { stepYears in monthOffset += stepYears ? 12 : 1 }
                )
                if let optionsMenu {
                    optionsMenu()
                }
            }

            let columns = (showWeekNumbers ? [GridItem(.fixed(22), spacing: 2)] : [])
                + Array(repeating: GridItem(.flexible(), spacing: 2), count: 7)

            LazyVGrid(columns: columns, spacing: 2) {
                if showWeekNumbers {
                    Text("W")
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(.tertiary)
                }
                ForEach(Array(weekdaySymbols.enumerated()), id: \.offset) { _, symbol in
                    Text(symbol)
                        .font(.system(size: 11, weight: .medium))
                        .foregroundStyle(.secondary)
                        .frame(maxWidth: .infinity)
                }
            }
            .padding(.bottom, 2)

            LazyVGrid(columns: columns, spacing: 2) {
                ForEach(0..<rowCount, id: \.self) { row in
                    if showWeekNumbers {
                        let firstOffset = row * 7 - leading
                        let rowDate = calendar.date(byAdding: .day, value: firstOffset, to: month.start) ?? month.start
                        Text("\(CalendarDateHelper.weekNumber(for: rowDate, calendar: calendar))")
                            .font(.system(size: 10).monospacedDigit())
                            .foregroundStyle(.tertiary)
                            .frame(height: 38)
                    }
                    ForEach(0..<7, id: \.self) { col in
                        let index = row * 7 + col
                        let dayOffset = index - leading
                        let isCurrentMonth = dayOffset >= 0 && dayOffset < dayCount
                        if let date = calendar.date(byAdding: .day, value: dayOffset, to: month.start) {
                            let dayStart = calendar.startOfDay(for: date)
                            let dayNum = calendar.component(.day, from: date)
                            let isToday = dayStart == todayStart
                            let isSelected = selectedStart == dayStart
                            let isHighlighted = highlightedDays.contains(dayStart)
                            let isWeekend = calendar.isDateInWeekend(date)
                            let dots = eventDots[dayStart] ?? []
                            let bsSub: String? = nepaliScript.flatMap { script in
                                NepaliCalendar.from(adDate: date, calendar: calendar)
                                    .map { NepaliCalendar.formatNumber($0.day, script: script) }
                            }

                            UnifiedCalendarCell(
                                primaryLabel: "\(dayNum)",
                                secondaryLabel: bsSub,
                                isCurrentMonth: isCurrentMonth,
                                isToday: isToday,
                                isSelected: isSelected,
                                isHighlighted: isHighlighted,
                                isRedDay: false,
                                isWeekendDimmed: isWeekend,
                                dots: dots,
                                tooltip: date.formatted(.dateTime.weekday(.wide).month(.wide).day().year())
                            ) {
                                if !isCurrentMonth {
                                    monthOffset += dayOffset < 0 ? -1 : 1
                                    selectedDate = dayStart
                                } else {
                                    selectedDate = (selectedStart == dayStart) ? nil : dayStart
                                }
                            }
                        } else {
                            Color.clear.frame(height: 38)
                        }
                    }
                }
            }

            if let selectedStart {
                HStack(spacing: 6) {
                    Text(selectedStart.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated).year()))
                        .font(.caption.weight(.medium))
                    Text("·").foregroundStyle(.tertiary)
                    Text(CalendarDateHelper.relativeDayLabel(for: selectedStart, today: today, calendar: calendar))
                        .font(.caption).foregroundStyle(.secondary)
                    Text("·").foregroundStyle(.tertiary)
                    Text("W\(CalendarDateHelper.weekNumber(for: selectedStart, calendar: calendar))")
                        .font(.caption.monospacedDigit()).foregroundStyle(.secondary)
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
                .padding(.top, 2)
            }
        }
        .onChange(of: monthOffset) { _, _ in
            if let next = calendar.date(byAdding: .month, value: monthOffset, to: today) {
                onMonthChange?(next)
            }
        }
    }

    private var weekdaySymbols: [String] {
        let symbols = calendar.shortStandaloneWeekdaySymbols
        let start = calendar.firstWeekday - 1
        return Array(symbols[start...] + symbols[..<start])
    }
}
