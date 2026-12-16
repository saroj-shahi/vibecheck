import AppKit
import SwiftUI

/// The To-do module: one Apple Reminders list. Header with the list name (menu to switch lists),
/// a spacious multi-line task composer with expandable details (notes, due date/time, priority),
/// open tasks, and a collapsible section of recently completed ones.
struct TodoPanel: View {
    @Environment(AppSettings.self) private var settings
    private var store: RemindersStore { .shared }

    var body: some View {
        let granted = store.access == .granted
        Panel(module: .todo, headline: granted && store.loaded ? "\(store.open.count)" : "—", subtitle: subtitle) {
            switch store.access {
            case .granted: TodoListView()
            case .notAsked: askView
            default: deniedView
            }
        }
        .onAppear { store.activate(requestAccess: true) }
    }

    private var subtitle: String? {
        guard store.access == .granted, store.loaded else { return nil }
        let due = store.dueNowCount
        if store.open.isEmpty { return String(localized: "All done") }
        return due > 0 ? String(localized: "open · \(due) due") : String(localized: "open")
    }

    private var askView: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("VibeCheck keeps your to-dos in Apple Reminders, so they sync with your other devices.")
                .font(.callout).fixedSize(horizontal: false, vertical: true)
            Button("Allow Access to Reminders") { store.activate(requestAccess: true) }
        }
    }

    private var deniedView: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(store.access == .restricted
                 ? "Reminders access is restricted on this Mac, so the to-do list can't be shown."
                 : "VibeCheck can't read Reminders. Turn VibeCheck on in System Settings › Privacy & Security › Reminders.")
                .font(.callout).fixedSize(horizontal: false, vertical: true)
            if store.access != .restricted {
                Button("Open Privacy Settings") { RemindersStore.openPrivacySettings() }
            }
        }
    }
}

private enum TodoFocus: Hashable {
    case addTitle
    case addNotes
    case editTitle(String)
    case editNotes(String)
}

/// The list itself, once access is granted.
private struct TodoListView: View {
    @Environment(AppSettings.self) private var settings
    private var store: RemindersStore { .shared }
    @AppStorage("todo.showCompleted") private var showCompleted = false

    // Composer state
    @State private var newTitle = ""
    @State private var newNotes = ""
    @State private var newHasDue = false
    @State private var newDueDate = Date()
    @State private var newHasTime = false
    @State private var newDueTime = TodoListView.defaultReminderTime()
    @State private var newPriority: TodoPriority = .none
    @State private var showAddDetails = false

    @FocusState private var focus: TodoFocus?
    @State private var returnKey = TodoReturnKey()

    // Row expand / inline edit state
    @State private var expandedID: String?
    @State private var editingID: String?
    @State private var editTitle = ""
    @State private var editNotes = ""
    @State private var editHasDue = false
    @State private var editDueDate = Date()
    @State private var editHasTime = false
    @State private var editDueTime = TodoListView.defaultReminderTime()
    @State private var editPriority: TodoPriority = .none

    /// Row whose delete button was pressed once and now asks to confirm.
    @State private var confirmingDeleteID: String?
    @State private var deleteResetTask: Task<Void, Never>?

    /// Brief undo banner after toggling completion.
    @State private var undoItem: TodoItem?
    @State private var undoTargetCompleted = false
    @State private var undoDismissTask: Task<Void, Never>?

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            header
            addComposer
            if let undoItem {
                undoBanner(for: undoItem)
                    .transition(.opacity.combined(with: .move(edge: .top)))
            }
            if let error = store.errorMessage {
                Text(error).font(.caption).foregroundStyle(.secondary)
            }
            if !store.loaded {
                ProgressView().controlSize(.small).frame(maxWidth: .infinity)
            } else if store.selectedList == nil {
                Text("No Reminders lists yet. Make one in the Reminders app.")
                    .font(.callout).foregroundStyle(.secondary)
            } else {
                openTasks
                if !store.completed.isEmpty { completedTasks }
            }
        }
        .onChange(of: focus) { _, activeFocus in
            switch activeFocus {
            case .addTitle:
                returnKey.install(
                    onReturn: { submit(); return true },
                    onCommandReturn: { submit(); return true },
                    onEscape: {
                        if !newTitle.isEmpty {
                            newTitle = ""
                        } else {
                            focus = nil
                        }
                        return true
                    }
                )
            case .addNotes:
                returnKey.install(
                    onReturn: { TodoReturnKey.insertNewlineInActiveEditor() },
                    onCommandReturn: { submit(); return true },
                    onEscape: { focus = nil; return true }
                )
            case .editTitle:
                returnKey.install(
                    onReturn: { commitEdit(); return true },
                    onCommandReturn: { commitEdit(); return true },
                    onEscape: { cancelEdit(); return true }
                )
            case .editNotes:
                returnKey.install(
                    onReturn: { TodoReturnKey.insertNewlineInActiveEditor() },
                    onCommandReturn: { commitEdit(); return true },
                    onEscape: { cancelEdit(); return true }
                )
            case nil:
                returnKey.remove()
            }
        }
        .onChange(of: store.wantsAddFocus, initial: true) { _, wants in
            guard wants else { return }
            store.wantsAddFocus = false
            DispatchQueue.main.async { focus = .addTitle }
        }
        .onDisappear {
            returnKey.remove()
            deleteResetTask?.cancel()
            undoDismissTask?.cancel()
        }
    }

    // MARK: Header

    private var header: some View {
        let selected = store.selectedList
        return HStack(spacing: 6) {
            Menu {
                ForEach(store.lists) { list in
                    Button {
                        settings.todo.listID = list.id
                    } label: {
                        if list.id == selected?.id { Label(list.title, systemImage: "checkmark") } else { Text(list.title) }
                    }
                }
            } label: {
                HStack(spacing: 5) {
                    Circle().fill(color(selected)).frame(width: 8, height: 8)
                    Text(selected?.title ?? String(localized: "Reminders")).font(.headline).lineLimit(1)
                    Image(systemName: "chevron.down").font(.system(size: 10, weight: .semibold)).foregroundStyle(.secondary)
                }
                .contentShape(Rectangle())
            }
            .menuStyle(.borderlessButton)
            .menuIndicator(.hidden)
            .fixedSize()
            .help("Switch list")
            .accessibilityLabel("List: \(selected?.title ?? "")")
            Spacer()
            Button(action: RemindersStore.openRemindersApp) {
                Image(systemName: "arrow.up.forward.app")
            }
            .buttonStyle(.borderless)
            .help("Open Reminders")
            .accessibilityLabel("Open Reminders")
        }
    }

    private func color(_ list: TodoList?) -> Color {
        guard let list else { return .secondary }
        return Color(red: list.red, green: list.green, blue: list.blue)
    }

    // MARK: Add Composer

    private var addComposer: some View {
        let isFocused = focus == .addTitle || focus == .addNotes
        let hasExtraDetails = newHasDue || newHasTime || newPriority != .none || TodoLogic.normalizedNotes(newNotes) != nil

        return VStack(alignment: .leading, spacing: 8) {
            TextField("Add a task…", text: $newTitle, axis: .vertical)
                .textFieldStyle(.plain)
                .font(.body)
                .lineLimit(2...5)
                .frame(maxWidth: .infinity, minHeight: 38, alignment: .topLeading)
                .focused($focus, equals: .addTitle)
                .contentShape(Rectangle())
                .onTapGesture { focus = .addTitle }

            if showAddDetails {
                TodoDetailFields(
                    notes: $newNotes,
                    hasDue: $newHasDue,
                    dueDate: $newDueDate,
                    hasTime: $newHasTime,
                    dueTime: $newDueTime,
                    priority: $newPriority,
                    focus: $focus,
                    notesFocus: .addNotes
                )
                .transition(.opacity.combined(with: .move(edge: .top)))
            }

            Divider().opacity(0.4)

            HStack(spacing: 6) {
                Menu {
                    ForEach([TodoQuickDue.today, .tomorrow, .nextWeek]) { option in
                        Button(option.title) {
                            newHasDue = true
                            newDueDate = option.date(from: Date()) ?? Date()
                        }
                    }
                    Button("Custom date & time…") {
                        newHasDue = true
                        withAnimation(.easeOut(duration: 0.16)) { showAddDetails = true }
                    }
                    if newHasDue {
                        Divider()
                        Button("Clear Due Date") {
                            newHasDue = false
                            newHasTime = false
                        }
                    }
                } label: {
                    HStack(spacing: 4) {
                        Image(systemName: "calendar").font(.system(size: 10.5))
                        Text(addDueSummary ?? String(localized: "Due"))
                            .font(.caption.weight(.medium))
                            .lineLimit(1)
                    }
                    .padding(.horizontal, 7)
                    .padding(.vertical, 3.5)
                    .background(Capsule().fill(newHasDue ? Color.accentColor.opacity(0.15) : Color.secondary.opacity(0.12)))
                    .foregroundStyle(newHasDue ? Color.accentColor : .secondary)
                }
                .menuStyle(.borderlessButton)
                .menuIndicator(.hidden)
                .fixedSize()
                .help("Set due date")
                .accessibilityLabel(addDueSummary.map { String(localized: "Due: \($0)") } ?? String(localized: "Set due date"))

                Button {
                    withAnimation(.easeOut(duration: 0.16)) {
                        showAddDetails.toggle()
                    }
                } label: {
                    HStack(spacing: 4) {
                        Image(systemName: "slider.horizontal.3").font(.system(size: 10))
                        Text("Details").font(.caption.weight(.medium))
                        Image(systemName: showAddDetails ? "chevron.up" : "chevron.down")
                            .font(.system(size: 8.5, weight: .semibold))
                    }
                    .padding(.horizontal, 7)
                    .padding(.vertical, 3.5)
                    .background(Capsule().fill((showAddDetails || hasExtraDetails) ? Color.accentColor.opacity(0.15) : Color.secondary.opacity(0.12)))
                    .foregroundStyle((showAddDetails || hasExtraDetails) ? Color.accentColor : .secondary)
                }
                .buttonStyle(.plain)
                .help("Add notes, date, time, or priority")
                .accessibilityLabel(showAddDetails ? "Hide task details" : "Add task details")

                Spacer(minLength: 4)

                Button(action: submit) {
                    HStack(spacing: 4) {
                        Text("Add")
                        KeyCap(text: "↩")
                    }
                }
                .buttonStyle(.borderedProminent)
                .controlSize(.small)
                .disabled(TodoLogic.normalizedTitle(newTitle) == nil)
                .help("Add task (Return)")
                .accessibilityLabel("Add task")
            }
        }
        .padding(.horizontal, 11)
        .padding(.vertical, 9)
        .background(RoundedRectangle(cornerRadius: 10, style: .continuous).fill(.quaternary.opacity(0.6)))
        .overlay(
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .strokeBorder(isFocused ? Color.accentColor.opacity(0.55) : .clear, lineWidth: 1)
        )
        .animation(.easeOut(duration: 0.14), value: isFocused)
    }

    private var addDueSummary: String? {
        guard newHasDue else { return nil }
        let combined = TodoLogic.combineDue(day: newDueDate, time: newDueTime, hasTime: newHasTime)
        let preview = TodoItem(id: "preview", title: "", due: combined, dueHasTime: newHasTime)
        return TodoLogic.dueText(preview, now: Date())
    }

    private func submit() {
        guard let title = TodoLogic.normalizedTitle(newTitle) else { return }
        let due = newHasDue ? TodoLogic.combineDue(day: newDueDate, time: newDueTime, hasTime: newHasTime) : nil
        let hasTime = newHasDue && newHasTime
        let notes = newNotes
        let priority = newPriority.rawValue

        newTitle = ""
        newNotes = ""
        newHasDue = false
        newDueDate = Date()
        newHasTime = false
        newDueTime = Self.defaultReminderTime()
        newPriority = .none
        withAnimation(.easeOut(duration: 0.14)) { showAddDetails = false }

        store.add(title: title, due: due, dueHasTime: hasTime, notes: notes, priority: priority)
    }

    private static func defaultReminderTime(calendar: Calendar = .current) -> Date {
        calendar.date(bySettingHour: 9, minute: 0, second: 0, of: Date()) ?? Date()
    }

    // MARK: Undo banner

    private func undoBanner(for item: TodoItem) -> some View {
        let label = undoTargetCompleted
            ? String(localized: "Reopened “\(item.title)”")
            : String(localized: "Completed “\(item.title)”")
        return HStack(spacing: 8) {
            Image(systemName: "arrow.uturn.backward")
                .font(.system(size: 10.5, weight: .semibold))
                .foregroundStyle(.secondary)
            Text(label)
                .font(.caption)
                .foregroundStyle(.secondary)
                .lineLimit(1)
            Spacer(minLength: 4)
            Button("Undo") { undoCompletion() }
                .buttonStyle(.borderless)
                .font(.caption.weight(.semibold))
        }
        .padding(.horizontal, 9)
        .padding(.vertical, 5)
        .background(RoundedRectangle(cornerRadius: 7, style: .continuous).fill(.quaternary.opacity(0.5)))
    }

    private func toggleCompletion(_ item: TodoItem) {
        let wasCompleted = item.completed
        if expandedID == item.id { expandedID = nil }
        if editingID == item.id { cancelEdit() }
        if confirmingDeleteID == item.id { clearDeleteConfirmation() }

        store.setCompleted(item, !wasCompleted)

        undoDismissTask?.cancel()
        withAnimation(.easeOut(duration: 0.16)) {
            undoItem = item
            undoTargetCompleted = wasCompleted
        }
        undoDismissTask = Task { @MainActor in
            try? await Task.sleep(for: .seconds(4))
            guard !Task.isCancelled else { return }
            withAnimation(.easeOut(duration: 0.16)) {
                undoItem = nil
            }
        }
    }

    private func undoCompletion() {
        guard let item = undoItem else { return }
        undoDismissTask?.cancel()
        let restoreCompleted = undoTargetCompleted
        withAnimation(.easeOut(duration: 0.14)) {
            undoItem = nil
        }
        store.setCompleted(item, restoreCompleted)
    }

    // MARK: Rows

    @ViewBuilder
    private var openTasks: some View {
        if store.open.isEmpty {
            HStack(spacing: 7) {
                Image(systemName: "checkmark.circle")
                    .font(.system(size: 13))
                    .foregroundStyle(.tertiary)
                Text(store.completed.isEmpty ? "Nothing to do." : "All done.")
                    .font(.callout)
                    .foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.vertical, 6)
            .padding(.horizontal, 4)
        } else {
            VStack(alignment: .leading, spacing: 2) {
                ForEach(store.open) { item in row(item) }
            }
        }
    }

    private var completedTasks: some View {
        VStack(alignment: .leading, spacing: 4) {
            Button {
                withAnimation(.easeOut(duration: 0.16)) { showCompleted.toggle() }
            } label: {
                HStack(spacing: 5) {
                    Image(systemName: "chevron.right")
                        .font(.system(size: 9.5, weight: .semibold))
                        .foregroundStyle(.tertiary)
                        .rotationEffect(.degrees(showCompleted ? 90 : 0))
                    SectionTitle(text: "Completed")
                    Text("\(store.completed.count)")
                        .font(.system(size: 10, weight: .medium, design: .rounded).monospacedDigit())
                        .foregroundStyle(.tertiary)
                    Spacer()
                }
                .padding(.top, 4)
                .padding(.vertical, 2)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel(showCompleted ? "Hide completed tasks" : "Show completed tasks")

            if showCompleted {
                VStack(alignment: .leading, spacing: 2) {
                    ForEach(store.completed) { item in row(item) }
                }
                .transition(.opacity)
            }
        }
    }

    private func row(_ item: TodoItem) -> some View {
        TodoRow(
            item: item,
            expanded: expandedID == item.id,
            editing: editingID == item.id,
            confirmingDelete: confirmingDeleteID == item.id,
            editTitle: $editTitle,
            editNotes: $editNotes,
            editHasDue: $editHasDue,
            editDueDate: $editDueDate,
            editHasTime: $editHasTime,
            editDueTime: $editDueTime,
            editPriority: $editPriority,
            focus: $focus,
            onToggle: { toggleCompletion(item) },
            onToggleExpand: {
                withAnimation(.easeOut(duration: 0.16)) {
                    if editingID == item.id { cancelEdit() }
                    clearDeleteConfirmation()
                    expandedID = expandedID == item.id ? nil : item.id
                }
            },
            onBeginEdit: { beginEdit(item) },
            onCommitEdit: commitEdit,
            onCancelEdit: cancelEdit,
            onReschedule: { due in store.setDue(item, due: due, hasTime: false) },
            onDelete: { handleDelete(item) },
            onRequestDeleteFromContextMenu: {
                withAnimation(.easeOut(duration: 0.16)) {
                    editingID = nil
                    expandedID = item.id
                    armDeleteConfirmation(for: item.id)
                }
            }
        )
    }

    // MARK: Inline Editing & Delete Confirmation

    private func beginEdit(_ item: TodoItem) {
        withAnimation(.easeOut(duration: 0.16)) {
            clearDeleteConfirmation()
            expandedID = item.id
            editTitle = item.title
            editNotes = item.notes ?? ""
            editHasDue = item.due != nil
            editDueDate = item.due ?? Date()
            editHasTime = item.due != nil && item.dueHasTime
            editDueTime = item.due ?? Self.defaultReminderTime()
            editPriority = TodoPriority.from(rawPriority: item.priority)
            editingID = item.id
        }
        DispatchQueue.main.async { focus = .editTitle(item.id) }
    }

    private func commitEdit() {
        guard let id = editingID,
              let item = store.open.first(where: { $0.id == id }) ?? store.completed.first(where: { $0.id == id }) else {
            cancelEdit()
            return
        }
        guard TodoLogic.normalizedTitle(editTitle) != nil else { return }
        let due = editHasDue ? TodoLogic.combineDue(day: editDueDate, time: editDueTime, hasTime: editHasTime) : nil
        store.update(
            item,
            title: editTitle,
            notes: editNotes,
            due: due,
            dueHasTime: editHasDue && editHasTime,
            priority: editPriority.rawValue
        )
        withAnimation(.easeOut(duration: 0.14)) {
            editingID = nil
            focus = nil
        }
    }

    private func cancelEdit() {
        withAnimation(.easeOut(duration: 0.14)) {
            editingID = nil
            focus = nil
        }
    }

    private func handleDelete(_ item: TodoItem) {
        if confirmingDeleteID == item.id {
            clearDeleteConfirmation()
            if expandedID == item.id { expandedID = nil }
            if editingID == item.id { editingID = nil }
            store.delete(item)
        } else {
            armDeleteConfirmation(for: item.id)
        }
    }

    private func armDeleteConfirmation(for id: String) {
        deleteResetTask?.cancel()
        confirmingDeleteID = id
        deleteResetTask = Task { @MainActor in
            try? await Task.sleep(for: .seconds(3))
            guard !Task.isCancelled else { return }
            if confirmingDeleteID == id { confirmingDeleteID = nil }
        }
    }

    private func clearDeleteConfirmation() {
        deleteResetTask?.cancel()
        deleteResetTask = nil
        confirmingDeleteID = nil
    }
}

/// Shared detail fields (notes, due date, optional time, priority) used by both the Add composer and inline Edit mode.
private struct TodoDetailFields: View {
    @Binding var notes: String
    @Binding var hasDue: Bool
    @Binding var dueDate: Date
    @Binding var hasTime: Bool
    @Binding var dueTime: Date
    @Binding var priority: TodoPriority
    var focus: FocusState<TodoFocus?>.Binding
    let notesFocus: TodoFocus

    var body: some View {
        let notesFocused = focus.wrappedValue == notesFocus
        VStack(alignment: .leading, spacing: 7) {
            TextField("Notes…", text: $notes, axis: .vertical)
                .textFieldStyle(.plain)
                .font(.callout)
                .lineLimit(2...5)
                .frame(maxWidth: .infinity, minHeight: 44, alignment: .topLeading)
                .focused(focus, equals: notesFocus)
                .padding(.horizontal, 8)
                .padding(.vertical, 6)
                .background(RoundedRectangle(cornerRadius: 7, style: .continuous).fill(.quaternary.opacity(0.45)))
                .overlay(
                    RoundedRectangle(cornerRadius: 7, style: .continuous)
                        .strokeBorder(notesFocused ? Color.accentColor.opacity(0.5) : .clear, lineWidth: 1)
                )
                .contentShape(Rectangle())
                .onTapGesture { focus.wrappedValue = notesFocus }

            HStack(spacing: 6) {
                Toggle("Due", isOn: $hasDue)
                    .toggleStyle(.checkbox)
                    .font(.caption)
                Spacer(minLength: 4)
                if hasDue {
                    DatePicker("", selection: $dueDate, displayedComponents: .date)
                        .labelsHidden()
                        .datePickerStyle(.stepperField)
                        .controlSize(.small)
                }
            }

            if hasDue {
                HStack(spacing: 6) {
                    Toggle("Time", isOn: $hasTime)
                        .toggleStyle(.checkbox)
                        .font(.caption)
                    Spacer(minLength: 4)
                    if hasTime {
                        DatePicker("", selection: $dueTime, displayedComponents: .hourAndMinute)
                            .labelsHidden()
                            .datePickerStyle(.stepperField)
                            .controlSize(.small)
                    }
                }
            }

            HStack(spacing: 6) {
                Text("Priority")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                Spacer(minLength: 4)
                HStack(spacing: 4) {
                    ForEach(TodoPriority.allCases) { option in
                        let selected = priority == option
                        Button {
                            priority = option
                        } label: {
                            Text(option.marks ?? String(localized: "None"))
                                .font(.caption2.weight(selected ? .semibold : .medium))
                                .padding(.horizontal, 7)
                                .padding(.vertical, 3)
                                .background(
                                    Capsule().fill(selected ? priorityTint(option).opacity(0.18) : Color.secondary.opacity(0.12))
                                )
                                .foregroundStyle(selected ? priorityTint(option) : .secondary)
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel(option == .none ? String(localized: "No priority") : String(localized: "\(option.title) priority"))
                    }
                }
            }
        }
    }

    private func priorityTint(_ option: TodoPriority) -> Color {
        switch option {
        case .high: .red
        case .medium: .orange
        case .low, .none: .accentColor
        }
    }
}

/// One task: dedicated circular checkbox button for completion, clickable text body to expand details
/// and inline actions/editing, with no accidental completion on text clicks.
private struct TodoRow: View {
    let item: TodoItem
    let expanded: Bool
    let editing: Bool
    let confirmingDelete: Bool
    @Binding var editTitle: String
    @Binding var editNotes: String
    @Binding var editHasDue: Bool
    @Binding var editDueDate: Date
    @Binding var editHasTime: Bool
    @Binding var editDueTime: Date
    @Binding var editPriority: TodoPriority
    var focus: FocusState<TodoFocus?>.Binding
    let onToggle: () -> Void
    let onToggleExpand: () -> Void
    let onBeginEdit: () -> Void
    let onCommitEdit: () -> Void
    let onCancelEdit: () -> Void
    let onReschedule: (Date?) -> Void
    let onDelete: () -> Void
    let onRequestDeleteFromContextMenu: () -> Void

    @State private var hovering = false
    @State private var hoveringCheckbox = false
    @State private var copied = false
    @State private var copiedResetTask: Task<Void, Never>?

    var body: some View {
        let now = Date()
        let bucket = TodoLogic.bucket(item, now: now)
        let overdue = !item.completed && bucket == .overdue
        let dueToday = !item.completed && bucket == .today
        let dueText = TodoLogic.dueText(item, now: now)
        let cleanNotes = TodoLogic.normalizedNotes(item.notes)

        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .top, spacing: 6) {
                checkboxButton(overdue: overdue, dueToday: dueToday)
                    .padding(.top, -2)

                if editing {
                    editFields
                } else {
                    Button(action: onToggleExpand) {
                        HStack(alignment: .top, spacing: 6) {
                            VStack(alignment: .leading, spacing: 2) {
                                titleText
                                    .font(.callout)
                                    .lineLimit(expanded ? nil : 2)
                                    .fixedSize(horizontal: false, vertical: true)
                                    .frame(maxWidth: .infinity, alignment: .leading)

                                if !expanded {
                                    collapsedMeta(dueText: dueText, cleanNotes: cleanNotes, overdue: overdue, dueToday: dueToday)
                                }
                            }

                            Image(systemName: "chevron.right")
                                .font(.system(size: 10, weight: .semibold))
                                .foregroundStyle(.tertiary)
                                .rotationEffect(.degrees(expanded ? 90 : 0))
                                .opacity(expanded || hovering ? 1 : 0)
                                .frame(width: 12, height: 18)
                        }
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(item.title)
                    .accessibilityHint(expanded ? "Collapse task details" : "Expand task details")
                }
            }

            if expanded && !editing {
                expandedDrawer(dueText: dueText, cleanNotes: cleanNotes, overdue: overdue, dueToday: dueToday, now: now)
            }
        }
        .opacity(item.completed && !expanded && !editing ? 0.65 : 1)
        .padding(.vertical, 5)
        .padding(.horizontal, 6)
        .background(
            RoundedRectangle(cornerRadius: 7, style: .continuous)
                .fill((hovering || expanded || editing) ? AnyShapeStyle(.quaternary.opacity(0.55)) : AnyShapeStyle(.clear))
        )
        .onHover { hovering = $0 }
        .onDisappear { copiedResetTask?.cancel() }
        .contextMenu {
            Button(item.completed ? "Mark as Not Done" : "Mark as Done", action: onToggle)
            Button("Edit", action: onBeginEdit)
            if !item.completed {
                Menu("Due Date") { dueMenuItems(now: now) }
            }
            Button("Copy Title", action: copyTitle)
            Button("Open in Reminders") { RemindersStore.openRemindersApp() }
            Divider()
            Button("Delete…", role: .destructive, action: onRequestDeleteFromContextMenu)
        }
        .accessibilityElement(children: .contain)
    }

    // MARK: Checkbox

    private func checkboxButton(overdue: Bool, dueToday: Bool) -> some View {
        let symbol: String = {
            if item.completed { return "checkmark.circle.fill" }
            return hoveringCheckbox ? "checkmark.circle" : "circle"
        }()
        let tint: AnyShapeStyle = {
            if item.completed {
                return hoveringCheckbox ? AnyShapeStyle(.primary) : AnyShapeStyle(.secondary)
            }
            if overdue { return AnyShapeStyle(.red) }
            if dueToday { return AnyShapeStyle(Color.accentColor) }
            return hoveringCheckbox ? AnyShapeStyle(.primary) : AnyShapeStyle(.tertiary)
        }()

        return Button(action: onToggle) {
            Image(systemName: symbol)
                .font(.system(size: 15))
                .foregroundStyle(tint)
                .frame(width: 24, height: 24)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .onHover { hoveringCheckbox = $0 }
        .help(item.completed ? "Mark as not done" : "Mark as done")
        .accessibilityLabel(item.completed ? "Mark \(item.title) as not done" : "Mark \(item.title) as done")
    }

    // MARK: Title & Metadata

    private var titleText: Text {
        let baseTitle = Text(item.title)
            .strikethrough(item.completed)
            .foregroundStyle(item.completed ? .secondary : .primary)

        guard let marks = TodoLogic.priorityMarks(item.priority) else { return baseTitle }
        let markColor: Color = {
            if item.completed { return .secondary }
            switch marks {
            case "!!!": return .red
            case "!!": return .orange
            default: return .secondary
            }
        }()
        let prefix = Text("\(marks) ")
            .fontWeight(.semibold)
            .foregroundStyle(markColor)
        return Text("\(prefix)\(baseTitle)")
    }

    @ViewBuilder
    private func collapsedMeta(dueText: String?, cleanNotes: String?, overdue: Bool, dueToday: Bool) -> some View {
        if dueText != nil || cleanNotes != nil {
            HStack(spacing: 5) {
                if !item.completed, let dueText {
                    Text(dueText)
                        .font(.caption)
                        .foregroundStyle(overdue ? AnyShapeStyle(.red) : dueToday ? AnyShapeStyle(Color.accentColor) : AnyShapeStyle(.secondary))
                }
                if let cleanNotes {
                    if !item.completed, dueText != nil {
                        Image(systemName: "note.text")
                            .font(.system(size: 10))
                            .foregroundStyle(.tertiary)
                    } else {
                        HStack(spacing: 3) {
                            Image(systemName: "note.text")
                                .font(.system(size: 10))
                            Text(cleanNotes)
                                .lineLimit(1)
                        }
                        .font(.caption)
                        .foregroundStyle(.tertiary)
                    }
                }
            }
        }
    }

    // MARK: Expanded Drawer

    private func expandedDrawer(dueText: String?, cleanNotes: String?, overdue: Bool, dueToday: Bool, now: Date) -> some View {
        VStack(alignment: .leading, spacing: 7) {
            if let cleanNotes {
                Text(cleanNotes)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
                    .textSelection(.enabled)
            }
            if !item.completed, let dueText {
                Label(dueText, systemImage: "calendar")
                    .font(.caption)
                    .foregroundStyle(overdue ? AnyShapeStyle(.red) : dueToday ? AnyShapeStyle(Color.accentColor) : AnyShapeStyle(.secondary))
            }

            HStack(spacing: 6) {
                Button(action: onBeginEdit) {
                    Label("Edit", systemImage: "pencil")
                }
                .buttonStyle(.bordered)
                .controlSize(.mini)
                .help("Edit task details")

                if !item.completed {
                    Menu {
                        dueMenuItems(now: now)
                    } label: {
                        Label("Due", systemImage: "calendar")
                    }
                    .menuStyle(.borderedButton)
                    .controlSize(.mini)
                    .fixedSize()
                    .help("Change due date")
                }

                Button(action: copyTitle) {
                    Image(systemName: copied ? "checkmark" : "doc.on.doc")
                        .foregroundStyle(copied ? AnyShapeStyle(Color.accentColor) : AnyShapeStyle(.secondary))
                }
                .buttonStyle(.bordered)
                .controlSize(.mini)
                .help(copied ? "Copied" : "Copy title")
                .accessibilityLabel(copied ? "Copied title" : "Copy title")

                Spacer(minLength: 4)

                Button(role: .destructive, action: onDelete) {
                    if confirmingDelete {
                        Text("Delete?")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(.red)
                    } else {
                        Image(systemName: "trash")
                            .font(.system(size: 11))
                            .foregroundStyle(.secondary)
                    }
                }
                .buttonStyle(.borderless)
                .padding(.horizontal, confirmingDelete ? 6 : 4)
                .padding(.vertical, 2)
                .background(
                    RoundedRectangle(cornerRadius: 5, style: .continuous)
                        .fill(confirmingDelete ? Color.red.opacity(0.14) : .clear)
                )
                .help(confirmingDelete ? "Click again to delete" : "Delete")
                .accessibilityLabel(confirmingDelete ? "Confirm delete \(item.title)" : "Delete \(item.title)")
            }
            .padding(.top, 1)
        }
        .padding(.leading, 30)
        .padding(.bottom, 2)
    }

    // MARK: Inline Edit

    private var editFields: some View {
        let titleFocused = focus.wrappedValue == .editTitle(item.id)
        return VStack(alignment: .leading, spacing: 7) {
            TextField("Task title", text: $editTitle, axis: .vertical)
                .textFieldStyle(.plain)
                .font(.body)
                .lineLimit(2...5)
                .frame(maxWidth: .infinity, minHeight: 36, alignment: .topLeading)
                .focused(focus, equals: .editTitle(item.id))
                .padding(.horizontal, 8)
                .padding(.vertical, 6)
                .background(RoundedRectangle(cornerRadius: 7, style: .continuous).fill(.quaternary.opacity(0.6)))
                .overlay(
                    RoundedRectangle(cornerRadius: 7, style: .continuous)
                        .strokeBorder(titleFocused ? Color.accentColor.opacity(0.5) : .clear, lineWidth: 1)
                )
                .contentShape(Rectangle())
                .onTapGesture { focus.wrappedValue = .editTitle(item.id) }

            TodoDetailFields(
                notes: $editNotes,
                hasDue: $editHasDue,
                dueDate: $editDueDate,
                hasTime: $editHasTime,
                dueTime: $editDueTime,
                priority: $editPriority,
                focus: focus,
                notesFocus: .editNotes(item.id)
            )

            HStack(spacing: 6) {
                Button("Cancel", action: onCancelEdit)
                    .buttonStyle(.bordered)
                    .controlSize(.mini)
                Spacer()
                Button(action: onCommitEdit) {
                    HStack(spacing: 4) {
                        Text("Save")
                        KeyCap(text: "↩")
                    }
                }
                .buttonStyle(.borderedProminent)
                .controlSize(.mini)
                .disabled(TodoLogic.normalizedTitle(editTitle) == nil)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    // MARK: Helpers

    @ViewBuilder
    private func dueMenuItems(now: Date) -> some View {
        ForEach([TodoQuickDue.today, .tomorrow, .nextWeek]) { option in
            Button(option.title) {
                onReschedule(option.date(from: now))
            }
        }
        if item.due != nil {
            Divider()
            Button("Clear Due Date") { onReschedule(nil) }
        }
    }

    private func copyTitle() {
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(item.title, forType: .string)
        copiedResetTask?.cancel()
        withAnimation(.easeOut(duration: 0.12)) { copied = true }
        copiedResetTask = Task { @MainActor in
            try? await Task.sleep(for: .seconds(1.2))
            guard !Task.isCancelled else { return }
            withAnimation(.easeOut(duration: 0.12)) { copied = false }
        }
    }
}

/// Return / ⌘↩ / Shift+Return / Escape in the "Add a task…" or inline edit fields: the deck's own
/// key monitor takes Return and Escape before the field sees them, so while a field has focus a later
/// monitor (macOS runs the newest first) handles them.
@MainActor
final class TodoReturnKey {
    private var monitor: Any?

    func install(onReturn: @escaping @MainActor () -> Bool,
                 onCommandReturn: @escaping @MainActor () -> Bool = { false },
                 onEscape: @escaping @MainActor () -> Bool) {
        remove()
        monitor = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { event in
            let code = event.keyCode
            let mods = event.modifierFlags.intersection([.command, .option, .control, .shift])
            let handled = MainActor.assumeIsolated { () -> Bool in
                // Closing the deck only orders it out, so the field never loses focus and this monitor stays.
                // Only keys aimed at the visible deck are ours; Return in Settings or any other window passes.
                guard let panel = event.window as? DeckPanel, panel.isVisible, panel.isKeyWindow else { return false }
                // Typing with an input method: Return confirms the composition, not the task.
                if let editor = NSApp.keyWindow?.firstResponder as? NSTextView, editor.hasMarkedText() { return false }
                switch code {
                case 36, 76:
                    if mods.isEmpty { return onReturn() }
                    if mods == .command { return onCommandReturn() }
                    if mods == .shift { return Self.insertNewlineInActiveEditor() }
                    return false
                case 53:
                    return mods.isEmpty ? onEscape() : false
                default:
                    return false
                }
            }
            return handled ? nil : event
        }
    }

    static func insertNewlineInActiveEditor() -> Bool {
        guard let editor = NSApp.keyWindow?.firstResponder as? NSTextView else { return false }
        editor.insertNewlineIgnoringFieldEditor(nil)
        return true
    }

    func remove() {
        if let monitor { NSEvent.removeMonitor(monitor) }
        monitor = nil
    }
}

private enum TodoQuickDue: String, CaseIterable, Identifiable {
    case none, today, tomorrow, nextWeek
    var id: String { rawValue }

    var title: String {
        switch self {
        case .none: String(localized: "No due date")
        case .today: String(localized: "Today")
        case .tomorrow: String(localized: "Tomorrow")
        case .nextWeek: String(localized: "Next week")
        }
    }

    func date(from now: Date, calendar: Calendar = .current) -> Date? {
        let start = calendar.startOfDay(for: now)
        switch self {
        case .none: return nil
        case .today: return start
        case .tomorrow: return calendar.date(byAdding: .day, value: 1, to: start)
        case .nextWeek: return calendar.date(byAdding: .day, value: 7, to: start)
        }
    }
}
