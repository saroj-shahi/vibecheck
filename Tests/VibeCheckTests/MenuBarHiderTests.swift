import CoreGraphics
import Foundation
import Testing
@testable import VibeCheck

struct MenuBarHiderTests {
    let screen = CGRect(x: 0, y: 0, width: 1512, height: 982)
    let secondScreen = CGRect(x: 1512, y: 0, width: 2560, height: 1440)

    @Test func collapseSafetyRequiresSeparatorLeftOfToggle() {
        let toggle = CGRect(x: 1200, y: 958, width: 22, height: 24)
        let sepLeft = CGRect(x: 1120, y: 958, width: 16, height: 24)
        let sepAdjacent = CGRect(x: 1184, y: 958, width: 16, height: 24)
        let sepRight = CGRect(x: 1230, y: 958, width: 16, height: 24)
        let sepOtherRow = CGRect(x: 1120, y: 1416, width: 16, height: 24)

        #expect(MenuBarHiderPolicy.canCollapse(separatorFrame: sepLeft, toggleFrame: toggle))
        #expect(MenuBarHiderPolicy.canCollapse(separatorFrame: sepAdjacent, toggleFrame: toggle))
        #expect(!MenuBarHiderPolicy.canCollapse(separatorFrame: sepRight, toggleFrame: toggle))
        #expect(!MenuBarHiderPolicy.canCollapse(separatorFrame: sepOtherRow, toggleFrame: toggle))
        #expect(!MenuBarHiderPolicy.canCollapse(separatorFrame: nil, toggleFrame: toggle))
        #expect(!MenuBarHiderPolicy.canCollapse(separatorFrame: sepLeft, toggleFrame: nil))
        #expect(!MenuBarHiderPolicy.canCollapse(separatorFrame: .zero, toggleFrame: toggle))
    }

    @Test func alwaysHiddenCollapseSafety() {
        let toggle = CGRect(x: 1200, y: 958, width: 22, height: 24)
        let sep = CGRect(x: 1120, y: 958, width: 16, height: 24)
        let alwaysLeft = CGRect(x: 1040, y: 958, width: 20, height: 24)
        let alwaysBetween = CGRect(x: 1150, y: 958, width: 20, height: 24)
        let alwaysRight = CGRect(x: 1240, y: 958, width: 20, height: 24)

        // Expanded primary: always-hidden divider must sit left of primary separator AND toggle.
        #expect(MenuBarHiderPolicy.canCollapseAlwaysHidden(alwaysFrame: alwaysLeft, separatorFrame: sep, toggleFrame: toggle, primaryCollapsed: false))
        #expect(!MenuBarHiderPolicy.canCollapseAlwaysHidden(alwaysFrame: alwaysBetween, separatorFrame: sep, toggleFrame: toggle, primaryCollapsed: false))
        #expect(!MenuBarHiderPolicy.canCollapseAlwaysHidden(alwaysFrame: alwaysRight, separatorFrame: sep, toggleFrame: toggle, primaryCollapsed: false))

        // Collapsed primary: checking against toggle still refuses if dragged right of toggle.
        #expect(MenuBarHiderPolicy.canCollapseAlwaysHidden(alwaysFrame: alwaysLeft, separatorFrame: sep, toggleFrame: toggle, primaryCollapsed: true))
        #expect(!MenuBarHiderPolicy.canCollapseAlwaysHidden(alwaysFrame: alwaysRight, separatorFrame: sep, toggleFrame: toggle, primaryCollapsed: true))
    }

    @Test func autoHideDefersOnCommandKeyOrMenuBarHover() {
        // Pointer in menu bar band on primary screen
        #expect(MenuBarHiderPolicy.shouldDeferAutoHide(mouseLocation: CGPoint(x: 800, y: 970),
                                                       screenFrames: [screen, secondScreen],
                                                       commandKeyHeld: false))
        // Pointer in menu bar band on secondary screen
        #expect(MenuBarHiderPolicy.shouldDeferAutoHide(mouseLocation: CGPoint(x: 2000, y: 1420),
                                                       screenFrames: [screen, secondScreen],
                                                       commandKeyHeld: false))
        // Pointer well below menu bar, no Command key
        #expect(!MenuBarHiderPolicy.shouldDeferAutoHide(mouseLocation: CGPoint(x: 800, y: 500),
                                                        screenFrames: [screen, secondScreen],
                                                        commandKeyHeld: false))
        // Pointer below menu bar, but Command key held (rearranging)
        #expect(MenuBarHiderPolicy.shouldDeferAutoHide(mouseLocation: CGPoint(x: 800, y: 500),
                                                       screenFrames: [screen, secondScreen],
                                                       commandKeyHeld: true))
    }

    @Test func autosaveNamesAndSanitization() {
        #expect(MenuBarHiderPolicy.autosaveName("toggle", generation: 0) == "vibecheck.barhider.toggle")
        #expect(MenuBarHiderPolicy.autosaveName("separator", generation: 2) == "vibecheck.barhider.separator.g2")
        #expect(MenuBarHiderPolicy.toggleSymbol(isCollapsed: true) == "chevron.left")
        #expect(MenuBarHiderPolicy.toggleSymbol(isCollapsed: false) == "chevron.right")

        #expect(MenuBarHiderPolicy.sanitizeAutoHideSeconds(0) == 0)
        #expect(MenuBarHiderPolicy.sanitizeAutoHideSeconds(15) == 15)
        #expect(MenuBarHiderPolicy.sanitizeAutoHideSeconds(60) == 60)
        #expect(MenuBarHiderPolicy.sanitizeAutoHideSeconds(999) == MenuBarHiderPolicy.defaultAutoHideSeconds)
        #expect(MenuBarHiderPolicy.sanitizeAutoHideSeconds(-5) == MenuBarHiderPolicy.defaultAutoHideSeconds)
    }

    @Test @MainActor func settingsPersistenceAndBackupRoundTrip() throws {
        let suiteName = "vibecheck.tests.barhider.\(UUID().uuidString)"
        let source = UserDefaults(suiteName: suiteName)!
        defer { source.removePersistentDomain(forName: suiteName) }

        let group = MenuBarGroup(defaults: source, isNewInstall: true)
        #expect(!group.barHiderEnabled)
        #expect(group.barHiderCollapseOnLaunch)
        #expect(group.barHiderAutoHideSeconds == 10)
        #expect(!group.barHiderAlwaysHiddenSection)
        #expect(!group.barHiderHotkey)
        #expect(group.barHiderGeneration == 0)

        group.barHiderEnabled = true
        group.barHiderCollapseOnLaunch = false
        group.barHiderAutoHideSeconds = 30
        group.barHiderAlwaysHiddenSection = true
        group.barHiderHotkey = true
        group.barHiderGeneration = 3

        let exported = try SettingsBackup.exportData(from: source)
        let targetName = "vibecheck.tests.barhider.import.\(UUID().uuidString)"
        let target = UserDefaults(suiteName: targetName)!
        defer { target.removePersistentDomain(forName: targetName) }

        try SettingsBackup.importData(exported, into: target)
        let imported = MenuBarGroup(defaults: target, isNewInstall: false)
        #expect(imported.barHiderEnabled)
        #expect(!imported.barHiderCollapseOnLaunch)
        #expect(imported.barHiderAutoHideSeconds == 30)
        #expect(imported.barHiderAlwaysHiddenSection)
        #expect(imported.barHiderHotkey)
        // Per-Mac divider generation is intentionally not transferred across Macs.
        #expect(imported.barHiderGeneration == 0)
    }

    @Test func searchIndexAndHotkeyIncludeBarHider() {
        #expect(HotkeyManager.Extra.barHider.key == "H")
        let hits = SettingsSearchIndex.search("hidden bar")
        #expect(hits.contains { $0.id == "menuBar.hider" && $0.section == .menuBar })
    }
}
