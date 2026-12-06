import AppKit
import Foundation
import Observation

/// Pure geometry, safety, and timer rules for the Hidden Bar-style menu bar hider.
enum MenuBarHiderPolicy {
    /// Width applied to the separator status item when collapsed: pushes every status item to its left off-screen.
    nonisolated static let collapsedLength: CGFloat = 10_000
    /// Compact widths when expanded so the dividers stay subtle and easy to ⌘-drag around.
    nonisolated static let toggleLength: CGFloat = 22
    nonisolated static let separatorExpandedLength: CGFloat = 16
    nonisolated static let alwaysHiddenExpandedLength: CGFloat = 20

    /// Valid auto-hide delays (in seconds); 0 means never auto-hide.
    nonisolated static let autoHideOptions: [Int] = [0, 5, 10, 15, 30, 60]
    nonisolated static let defaultAutoHideSeconds: Int = 10

    /// Clamps persisted or imported delays to the supported set.
    nonisolated static func sanitizeAutoHideSeconds(_ raw: Int) -> Int {
        autoHideOptions.contains(raw) ? raw : defaultAutoHideSeconds
    }

    /// Autosave name for each bar-hider status item. Kept separate from `statusItemGeneration` so
    /// reordering VibeCheck modules never disturbs where the user placed the divider among other apps' icons.
    nonisolated static func autosaveName(_ role: String, generation: Int) -> String {
        generation > 0 ? "vibecheck.barhider.\(role).g\(generation)" : "vibecheck.barhider.\(role)"
    }

    /// Verifies the divider sits strictly to the left of the toggle chevron on the same display strip.
    /// Collapsing when the divider is to the right of the chevron would hide the toggle itself.
    nonisolated static func canCollapse(separatorFrame: CGRect?, toggleFrame: CGRect?) -> Bool {
        guard let sep = separatorFrame, let tog = toggleFrame,
              sep.width > 0, tog.width > 0 else { return false }
        // Must share the same menu bar vertical band (same display).
        guard abs(sep.midY - tog.midY) <= 40 else { return false }
        // Allow up to 4 pt tolerance for AppKit rounding while guaranteeing left-of-toggle ordering.
        return sep.maxX <= tog.minX + 4
    }

    /// Verifies the optional always-hidden divider sits to the left of the primary separator (or toggle if separator is collapsed).
    nonisolated static func canCollapseAlwaysHidden(alwaysFrame: CGRect?,
                                                    separatorFrame: CGRect?,
                                                    toggleFrame: CGRect?,
                                                    primaryCollapsed: Bool) -> Bool {
        guard let always = alwaysFrame, let tog = toggleFrame,
              always.width > 0, tog.width > 0 else { return false }
        guard abs(always.midY - tog.midY) <= 40 else { return false }
        if !primaryCollapsed, let sep = separatorFrame, sep.width > 0, abs(sep.midY - tog.midY) <= 40 {
            return always.maxX <= sep.minX + 4 && sep.maxX <= tog.minX + 4
        }
        return always.maxX <= tog.minX + 4
    }

    /// True when auto-hide should wait a moment instead of collapsing right under the user's cursor or during ⌘-drag.
    nonisolated static func shouldDeferAutoHide(mouseLocation: CGPoint,
                                                screenFrames: [CGRect],
                                                commandKeyHeld: Bool,
                                                menuBarBandHeight: CGFloat = 38) -> Bool {
        if commandKeyHeld { return true }
        return screenFrames.contains { frame in
            mouseLocation.x >= frame.minX && mouseLocation.x <= frame.maxX
                && mouseLocation.y <= frame.maxY + 1
                && mouseLocation.y >= frame.maxY - menuBarBandHeight
        }
    }

    /// SF Symbol name for the toggle chevron: `<` when collapsed (expand left), `>` when expanded (collapse right).
    nonisolated static func toggleSymbol(isCollapsed: Bool) -> String {
        isCollapsed ? "chevron.left" : "chevron.right"
    }

    /// Human-readable label for an auto-hide delay value.
    nonisolated static func autoHideLabel(seconds: Int) -> String {
        switch seconds {
        case 0: return String(localized: "Never")
        case 60: return String(localized: "1 minute")
        default: return String(localized: "\(seconds) seconds")
        }
    }
}

/// Hidden Bar-style menu bar icon manager: places a toggle chevron (`‹`/`›`) and a divider (`|`) in the menu bar.
/// Any macOS or third-party menu bar icon ⌘-dragged to the left of `|` is pushed off-screen when collapsed.
/// Works across all macOS versions with zero extra permissions.
@Observable
@MainActor
final class MenuBarHider: NSObject {
    static let shared = MenuBarHider()

    /// Whether icons to the left of the primary divider (`|`) are currently hidden.
    private(set) var isCollapsed = false
    /// Whether the optional always-hidden section (`||`) is temporarily revealed.
    private(set) var alwaysHiddenRevealed = false
    /// True when the user dragged `|` to the right of the chevron so collapsing is blocked for safety.
    private(set) var isMisplaced = false

    private var toggleItem: NSStatusItem?
    private var separatorItem: NSStatusItem?
    private var alwaysHiddenItem: NSStatusItem?
    private var installedGeneration: Int = -1
    private var autoHideTimer: Timer?
    private var launchCollapseTask: Task<Void, Never>?
    private var moveObservers: [NSObjectProtocol] = []
    private var hasAppliedLaunchCollapse = false

    /// Called when the user clicks "Menu Bar Settings…" from the chevron's right-click menu.
    var onOpenSettings: (() -> Void)?

    private override init() { super.init() }

    /// True when the bar hider is switched on and currently hiding icons.
    var isActiveAndCollapsed: Bool {
        toggleItem != nil && isCollapsed
    }

    /// Visibility probe for `MenuBarVisibility` so launch checks see the toggle chevron.
    var toggleVisibilityProbe: (probe: MenuBarVisibility.Probe, notchHidden: Bool)? {
        guard let window = toggleItem?.button?.window else { return nil }
        let probe = MenuBarVisibility.Probe(hasWindow: true, isVisible: window.isVisible, frame: window.frame)
        let screen = window.screen ?? NSScreen.main
        let notchHidden = screen.map {
            NotchFit.isHidden(itemRect: window.frame, screenFrame: $0.frame,
                              notchLeft: $0.auxiliaryTopLeftArea, notchRight: $0.auxiliaryTopRightArea)
        } ?? false
        return (probe, notchHidden)
    }

    /// Syncs status items and timers with `AppSettings.shared.menuBar`. Safe to call repeatedly.
    func sync(with settings: AppSettings = .shared) {
        let config = settings.menuBar
        guard config.barHiderEnabled else {
            teardown()
            return
        }

        let generation = config.barHiderGeneration
        let needsRebuild = toggleItem == nil || separatorItem == nil || installedGeneration != generation
        if needsRebuild {
            removeItems()
            installedGeneration = generation
            isCollapsed = false
            alwaysHiddenRevealed = false
            isMisplaced = false
            createItems(generation: generation, includeAlwaysHidden: config.barHiderAlwaysHiddenSection)
            installMoveObservers()
        } else {
            syncAlwaysHiddenItem(enabled: config.barHiderAlwaysHiddenSection, generation: generation)
        }

        applyVisuals()

        // Collapse once after initial creation if "Hide automatically on launch" is enabled.
        if needsRebuild && config.barHiderCollapseOnLaunch && !hasAppliedLaunchCollapse {
            hasAppliedLaunchCollapse = true
            scheduleInitialCollapse()
        } else if !isCollapsed {
            scheduleAutoHideIfNeeded()
        }
    }

    /// Toggles the hidden section between collapsed and expanded.
    func toggle() {
        guard toggleItem != nil, separatorItem != nil else { return }
        if isCollapsed {
            expand()
        } else {
            collapse(interactive: true)
        }
    }

    /// Expands the menu bar so icons to the left of `|` are visible.
    func expand(revealAlwaysHidden: Bool = false) {
        guard toggleItem != nil, separatorItem != nil else { return }
        launchCollapseTask?.cancel()
        isCollapsed = false
        if revealAlwaysHidden && alwaysHiddenItem != nil {
            alwaysHiddenRevealed = true
        }
        applyVisuals()
        checkPlacement()
        scheduleAutoHideIfNeeded()
    }

    /// Collapses icons to the left of `|` (and re-hides the always-hidden section).
    @discardableResult
    func collapse(interactive: Bool = false) -> Bool {
        guard let sep = separatorItem, let tog = toggleItem else { return false }
        cancelAutoHide()
        alwaysHiddenRevealed = false

        let sepFrame = sep.button?.window?.frame
        let togFrame = tog.button?.window?.frame
        guard MenuBarHiderPolicy.canCollapse(separatorFrame: sepFrame, toggleFrame: togFrame) else {
            isMisplaced = true
            applyVisuals()
            if interactive {
                showMisplacedMenu()
            }
            return false
        }

        isMisplaced = false
        isCollapsed = true
        applyVisuals()
        return true
    }

    /// Toggles the optional always-hidden section (`||`).
    func toggleAlwaysHidden() {
        guard alwaysHiddenItem != nil else { return }
        if alwaysHiddenRevealed {
            alwaysHiddenRevealed = false
            applyVisuals()
        } else {
            expand(revealAlwaysHidden: true)
        }
    }

    /// Bumps the bar hider's autosave generation and recreates the toggle and divider(s) in guaranteed right-to-left order.
    func resetPositions(settings: AppSettings = .shared) {
        cancelAutoHide()
        launchCollapseTask?.cancel()
        isCollapsed = false
        alwaysHiddenRevealed = false
        isMisplaced = false
        settings.menuBar.barHiderGeneration += 1
        sync(with: settings)
    }

    /// Restores normal widths and removes all bar-hider status items (called on disable or app quit).
    func teardown() {
        cancelAutoHide()
        launchCollapseTask?.cancel()
        launchCollapseTask = nil
        removeMoveObservers()
        removeItems()
        isCollapsed = false
        alwaysHiddenRevealed = false
        isMisplaced = false
        installedGeneration = -1
        hasAppliedLaunchCollapse = false
    }

    // MARK: - Status Item Lifecycle

    private func createItems(generation: Int, includeAlwaysHidden: Bool) {
        // AppKit places each newly created status item to the LEFT of existing ones.
        // Order: 1) toggle chevron (rightmost), 2) primary divider `|`, 3) optional always-hidden `||` (leftmost).
        let toggle = NSStatusBar.system.statusItem(withLength: MenuBarHiderPolicy.toggleLength)
        toggle.autosaveName = MenuBarHiderPolicy.autosaveName("toggle", generation: generation)
        toggle.isVisible = true
        if let button = toggle.button {
            button.target = self
            button.action = #selector(toggleClicked(_:))
            button.sendAction(on: [.leftMouseUp, .rightMouseUp])
            button.setAccessibilityLabel(String(localized: "VibeCheck Menu Bar Hider"))
        }
        toggleItem = toggle

        let sep = NSStatusBar.system.statusItem(withLength: MenuBarHiderPolicy.separatorExpandedLength)
        sep.autosaveName = MenuBarHiderPolicy.autosaveName("separator", generation: generation)
        sep.isVisible = true
        if let button = sep.button {
            button.target = self
            button.action = #selector(separatorClicked(_:))
            button.sendAction(on: [.rightMouseUp])
            button.setAccessibilityLabel(String(localized: "Menu bar divider"))
        }
        separatorItem = sep

        if includeAlwaysHidden {
            createAlwaysHiddenItem(generation: generation)
        }
    }

    private func createAlwaysHiddenItem(generation: Int) {
        let always = NSStatusBar.system.statusItem(withLength: MenuBarHiderPolicy.alwaysHiddenExpandedLength)
        always.autosaveName = MenuBarHiderPolicy.autosaveName("always", generation: generation)
        always.isVisible = true
        if let button = always.button {
            button.target = self
            button.action = #selector(separatorClicked(_:))
            button.sendAction(on: [.rightMouseUp])
            button.setAccessibilityLabel(String(localized: "Always-hidden menu bar divider"))
        }
        alwaysHiddenItem = always
        // Wait briefly for macOS to assign the new window frame before collapsing the always-hidden section.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { [weak self] in
            MainActor.assumeIsolated { self?.applyVisuals() }
        }
    }

    private func syncAlwaysHiddenItem(enabled: Bool, generation: Int) {
        if enabled && alwaysHiddenItem == nil {
            alwaysHiddenRevealed = true
            createAlwaysHiddenItem(generation: generation)
            expand(revealAlwaysHidden: true)
        } else if !enabled, let item = alwaysHiddenItem {
            item.length = MenuBarHiderPolicy.alwaysHiddenExpandedLength
            NSStatusBar.system.removeStatusItem(item)
            alwaysHiddenItem = nil
            alwaysHiddenRevealed = false
        }
    }

    private func removeItems() {
        // Restore narrow lengths before removing so macOS immediately restores neighbouring items.
        if let always = alwaysHiddenItem {
            always.length = MenuBarHiderPolicy.alwaysHiddenExpandedLength
            NSStatusBar.system.removeStatusItem(always)
            alwaysHiddenItem = nil
        }
        if let sep = separatorItem {
            sep.length = MenuBarHiderPolicy.separatorExpandedLength
            NSStatusBar.system.removeStatusItem(sep)
            separatorItem = nil
        }
        if let toggle = toggleItem {
            NSStatusBar.system.removeStatusItem(toggle)
            toggleItem = nil
        }
    }

    // MARK: - Visuals & Placement

    private func applyVisuals() {
        if let button = toggleItem?.button {
            let symbol = MenuBarHiderPolicy.toggleSymbol(isCollapsed: isCollapsed)
            let config = NSImage.SymbolConfiguration(pointSize: 12, weight: .semibold)
            let img = NSImage(systemSymbolName: symbol, accessibilityDescription: nil)?
                .withSymbolConfiguration(config)
            img?.isTemplate = true
            button.image = img
            button.imagePosition = .imageOnly
            if isMisplaced {
                button.toolTip = String(localized: "Divider is to the right of the chevron. Right-click to reset its position.")
            } else if isCollapsed {
                button.toolTip = String(localized: "Show hidden menu bar icons (right-click for options)")
            } else {
                button.toolTip = String(localized: "Hide menu bar icons left of | (right-click for options)")
            }
        }

        if let sep = separatorItem, let button = sep.button {
            if isCollapsed {
                sep.length = MenuBarHiderPolicy.collapsedLength
                button.image = nil
                button.toolTip = nil
                button.isEnabled = false
            } else {
                sep.length = MenuBarHiderPolicy.separatorExpandedLength
                button.image = Self.dividerImage(double: false)
                button.imagePosition = .imageOnly
                button.isEnabled = true
                button.toolTip = String(localized: "Hold ⌘ and drag menu bar icons to the left of this divider to hide them")
            }
        }

        if let always = alwaysHiddenItem, let button = always.button {
            let alreadyCollapsed = always.length >= MenuBarHiderPolicy.collapsedLength
            let canHide = !alwaysHiddenRevealed && (alreadyCollapsed || MenuBarHiderPolicy.canCollapseAlwaysHidden(
                alwaysFrame: button.window?.frame,
                separatorFrame: separatorItem?.button?.window?.frame,
                toggleFrame: toggleItem?.button?.window?.frame,
                primaryCollapsed: isCollapsed
            ))
            if canHide {
                always.length = MenuBarHiderPolicy.collapsedLength
                button.image = nil
                button.toolTip = nil
                button.isEnabled = false
            } else {
                always.length = MenuBarHiderPolicy.alwaysHiddenExpandedLength
                button.image = Self.dividerImage(double: true)
                button.imagePosition = .imageOnly
                button.isEnabled = true
                button.toolTip = String(localized: "Hold ⌘ and drag icons left of this divider to always hide them (⌥-click chevron to peek)")
            }
        }
    }

    /// Draws a crisp template vertical divider (`|` or `||`) that adapts to light/dark menu bars on every macOS version.
    private static func dividerImage(double: Bool) -> NSImage {
        let size = NSSize(width: double ? 10 : 6, height: 18)
        let image = NSImage(size: size, flipped: false) { _ in
            NSColor.labelColor.withAlphaComponent(0.55).setFill()
            if double {
                NSBezierPath(roundedRect: NSRect(x: 2.0, y: 3.5, width: 1.5, height: 11), xRadius: 0.75, yRadius: 0.75).fill()
                NSBezierPath(roundedRect: NSRect(x: 6.0, y: 3.5, width: 1.5, height: 11), xRadius: 0.75, yRadius: 0.75).fill()
            } else {
                NSBezierPath(roundedRect: NSRect(x: 2.25, y: 3.5, width: 1.5, height: 11), xRadius: 0.75, yRadius: 0.75).fill()
            }
            return true
        }
        image.isTemplate = true
        return image
    }

    private func checkPlacement() {
        guard !isCollapsed, let sep = separatorItem, let tog = toggleItem else { return }
        let sepFrame = sep.button?.window?.frame
        let togFrame = tog.button?.window?.frame
        // Only flag misplaced once both windows actually have frames.
        guard let sf = sepFrame, let tf = togFrame, sf.width > 0, tf.width > 0 else { return }
        let misplaced = !MenuBarHiderPolicy.canCollapse(separatorFrame: sf, toggleFrame: tf)
        if misplaced != isMisplaced {
            isMisplaced = misplaced
            applyVisuals()
        }
    }

    private func installMoveObservers() {
        removeMoveObservers()
        let center = NotificationCenter.default
        let windows = [toggleItem?.button?.window, separatorItem?.button?.window].compactMap { $0 }
        for window in windows {
            let token = center.addObserver(forName: NSWindow.didMoveNotification, object: window, queue: .main) { [weak self] _ in
                MainActor.assumeIsolated { self?.checkPlacement() }
            }
            moveObservers.append(token)
        }
    }

    private func removeMoveObservers() {
        let center = NotificationCenter.default
        for token in moveObservers { center.removeObserver(token) }
        moveObservers.removeAll()
    }

    // MARK: - Timers

    private func scheduleInitialCollapse() {
        launchCollapseTask?.cancel()
        launchCollapseTask = Task { [weak self] in
            // Let macOS settle the status bar item frames after launch before verifying divider order.
            try? await Task.sleep(for: .milliseconds(900))
            guard !Task.isCancelled, let self, AppSettings.shared.menuBar.barHiderEnabled else { return }
            _ = self.collapse(interactive: false)
        }
    }

    /// Re-arms or cancels the auto-hide timer when the user changes the delay in Settings.
    func rescheduleAutoHide() {
        scheduleAutoHideIfNeeded()
    }

    private func scheduleAutoHideIfNeeded() {
        cancelAutoHide()
        guard !isCollapsed else { return }
        let seconds = AppSettings.shared.menuBar.barHiderAutoHideSeconds
        guard seconds > 0 else { return }
        armAutoHideTimer(delay: TimeInterval(seconds))
    }

    private func armAutoHideTimer(delay: TimeInterval) {
        cancelAutoHide()
        let timer = Timer(timeInterval: delay, repeats: false) { [weak self] _ in
            MainActor.assumeIsolated { self?.autoHideFired() }
        }
        timer.tolerance = 0.5
        RunLoop.main.add(timer, forMode: .common)
        autoHideTimer = timer
    }

    private func autoHideFired() {
        autoHideTimer = nil
        guard !isCollapsed, AppSettings.shared.menuBar.barHiderEnabled,
              AppSettings.shared.menuBar.barHiderAutoHideSeconds > 0 else { return }
        let deferCollapse = MenuBarHiderPolicy.shouldDeferAutoHide(
            mouseLocation: NSEvent.mouseLocation,
            screenFrames: NSScreen.screens.map(\.frame),
            commandKeyHeld: NSEvent.modifierFlags.contains(.command)
        )
        if deferCollapse {
            // User is hovering the menu bar or ⌘-dragging icons: check again shortly.
            armAutoHideTimer(delay: 3)
            return
        }
        _ = collapse(interactive: false)
    }

    private func cancelAutoHide() {
        autoHideTimer?.invalidate()
        autoHideTimer = nil
    }

    // MARK: - Actions & Context Menu

    @objc private func toggleClicked(_ sender: NSStatusBarButton) {
        let event = NSApp.currentEvent
        let wantsMenu = event?.type == .rightMouseUp || event?.modifierFlags.contains(.control) == true
        if wantsMenu {
            showContextMenu()
            return
        }
        if event?.modifierFlags.contains(.option) == true, alwaysHiddenItem != nil {
            toggleAlwaysHidden()
            return
        }
        toggle()
    }

    @objc private func separatorClicked(_ sender: NSStatusBarButton) {
        showContextMenu()
    }

    private func showMisplacedMenu() {
        let menu = NSMenu()
        let note = NSMenuItem(title: String(localized: "Move the | divider left of › to hide icons"), action: nil, keyEquivalent: "")
        note.isEnabled = false
        menu.addItem(note)
        let reset = NSMenuItem(title: String(localized: "Reset Divider Position"), action: #selector(menuResetPositions), keyEquivalent: "")
        reset.target = self
        menu.addItem(reset)
        menu.addItem(.separator())
        let prefs = NSMenuItem(title: String(localized: "Menu Bar Settings…"), action: #selector(menuOpenSettings), keyEquivalent: "")
        prefs.target = self
        menu.addItem(prefs)
        presentMenu(menu)
    }

    private func showContextMenu() {
        let menu = NSMenu()
        let toggleTitle = isCollapsed
            ? String(localized: "Show Hidden Icons")
            : String(localized: "Hide Menu Bar Icons")
        let toggleEntry = NSMenuItem(title: toggleTitle, action: #selector(menuToggle), keyEquivalent: "")
        toggleEntry.target = self
        menu.addItem(toggleEntry)

        if alwaysHiddenItem != nil {
            let alwaysTitle = alwaysHiddenRevealed
                ? String(localized: "Hide Always-Hidden Icons")
                : String(localized: "Show Always-Hidden Icons")
            let alwaysEntry = NSMenuItem(title: alwaysTitle, action: #selector(menuToggleAlwaysHidden), keyEquivalent: "")
            alwaysEntry.target = self
            menu.addItem(alwaysEntry)
        }

        menu.addItem(.separator())

        let autoHideItem = NSMenuItem(title: String(localized: "Auto-Hide After Expanding"), action: nil, keyEquivalent: "")
        let sub = NSMenu()
        let currentDelay = AppSettings.shared.menuBar.barHiderAutoHideSeconds
        for option in MenuBarHiderPolicy.autoHideOptions {
            let entry = NSMenuItem(title: MenuBarHiderPolicy.autoHideLabel(seconds: option),
                                   action: #selector(menuSelectAutoHide(_:)),
                                   keyEquivalent: "")
            entry.target = self
            entry.tag = option
            entry.state = option == currentDelay ? .on : .off
            sub.addItem(entry)
        }
        autoHideItem.submenu = sub
        menu.addItem(autoHideItem)

        let reset = NSMenuItem(title: String(localized: "Reset Divider Position"), action: #selector(menuResetPositions), keyEquivalent: "")
        reset.target = self
        menu.addItem(reset)

        menu.addItem(.separator())

        let prefs = NSMenuItem(title: String(localized: "Menu Bar Settings…"), action: #selector(menuOpenSettings), keyEquivalent: "")
        prefs.target = self
        menu.addItem(prefs)

        presentMenu(menu)
    }

    private func presentMenu(_ menu: NSMenu) {
        guard let toggleItem else { return }
        toggleItem.menu = menu
        toggleItem.button?.performClick(nil)
        toggleItem.menu = nil
    }

    @objc private func menuToggle() { toggle() }
    @objc private func menuToggleAlwaysHidden() { toggleAlwaysHidden() }

    @objc private func menuSelectAutoHide(_ sender: NSMenuItem) {
        AppSettings.shared.menuBar.barHiderAutoHideSeconds = sender.tag
        if !isCollapsed { scheduleAutoHideIfNeeded() }
    }

    @objc private func menuResetPositions() { resetPositions() }
    @objc private func menuOpenSettings() { onOpenSettings?() }
}
