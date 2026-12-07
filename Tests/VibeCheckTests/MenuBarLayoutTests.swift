import AppKit
import SwiftUI
import Testing
@testable import VibeCheck

@MainActor
struct MenuBarLayoutTests {
    private func width(_ view: some View, stats: SystemStats, settings: AppSettings) -> CGFloat {
        NSHostingView(rootView: view.environment(stats).environment(settings)
            ).fittingSize.width
    }

    @Test func tighterSpacingNarrowsEveryItem() {
        let stats = SystemStats()
        let settings = AppSettings.shared
        let original = settings.menuBar.spacing
        defer { settings.menuBar.spacing = original }

        var report: [String] = []
        for module in Module.allCases {
            var widths: [CGFloat] = []
            for spacing in MenuBarSpacing.allCases {
                settings.menuBar.spacing = spacing
                widths.append(width(MenuBarLabel(module: module), stats: stats, settings: settings))
            }
            report.append("\(module.rawValue): \(widths.map { Int($0) })")
            #expect(widths.allSatisfy { $0 > 20 && $0 < 200 }, "\(module) widths \(widths)")
            #expect(widths[0] > widths[1] && widths[1] > widths[2], "\(module) widths \(widths)")
        }
        print("menu bar widths normal/compact/tight →", report.joined(separator: ", "))
    }

    /// Settings' menu bar preview hosts these labels with only settings and stats in the environment
    /// (2026-11-19: the ring label required the drop state and opening Settings crashed).
    @Test func previewLabelsNeedOnlySettingsAndStats() {
        let stats = SystemStats()
        let settings = AppSettings.shared
        let original = (settings.menuBar.style, settings.menuBar.showVibeRing)
        defer { settings.menuBar.style = original.0; settings.menuBar.showVibeRing = original.1 }
        for style in MenuBarStyle.allCases {
            settings.menuBar.style = style
            settings.menuBar.showVibeRing = true
            #expect(width(VibeItemLabel(), stats: stats, settings: settings) > 10, "\(style)")
            #expect(width(CombinedLabel(), stats: stats, settings: settings) > 10, "\(style)")
        }
    }

    @Test func combinedItemShrinksWithSpacing() {
        let stats = SystemStats()
        let settings = AppSettings.shared
        let original = settings.menuBar.spacing
        defer { settings.menuBar.spacing = original }
        let widths = MenuBarSpacing.allCases.map { spacing -> CGFloat in
            settings.menuBar.spacing = spacing
            return width(CombinedLabel(), stats: stats, settings: settings)
        }
        print("combined widths normal/compact/tight →", widths.map { Int($0) })
        #expect(widths[0] > widths[1] && widths[1] > widths[2])
    }

    @Test func spacingCasesIncludeCustomFourth() {
        #expect(MenuBarSpacing.allCases == [.normal, .compact, .tight, .custom])
    }

    @Test func menuBarIconsShareUniformWidthAndHeight() {
        #expect(MenuBarIcon.width == 16)
        #expect(MenuBarIcon.height == 16)
        #expect(AwakeCup.size == 16)
        #expect(VibeRing.menuBarSize == 14)
        #expect(RingSymbol.weight(lineWidth: VibeRing.menuBarLineWidth, size: VibeRing.menuBarSize) == .regular)

        let narrow = NSHostingView(rootView: MenuBarIcon(systemName: "thermometer.medium")).fittingSize
        let wide = NSHostingView(rootView: MenuBarIcon(systemName: "network")).fittingSize
        let wider = NSHostingView(rootView: MenuBarIcon(systemName: "cloud.sun")).fittingSize
        let ring = NSHostingView(rootView: VibeRing(vibe: .vibing)).fittingSize
        #expect(narrow == CGSize(width: 16, height: 16))
        #expect(wide == CGSize(width: 16, height: 16))
        #expect(wider == CGSize(width: 16, height: 16))
        #expect(ring == CGSize(width: 16, height: 16))
    }

    @Test func customItemSpacingChangesCombinedAndSeparateWidths() {
        let stats = SystemStats()
        let settings = AppSettings.shared
        let originalSpacing = settings.menuBar.spacing
        let originalItem = settings.menuBar.customItemSpacing
        defer {
            settings.menuBar.spacing = originalSpacing
            settings.menuBar.customItemSpacing = originalItem
        }

        settings.menuBar.spacing = .custom
        settings.menuBar.customItemSpacing = 2
        let narrowCombined = width(CombinedLabel(), stats: stats, settings: settings)
        let narrowSingle = width(MenuBarLabel(module: .cpu, padded: true), stats: stats, settings: settings)

        settings.menuBar.customItemSpacing = 14
        let wideCombined = width(CombinedLabel(), stats: stats, settings: settings)
        let wideSingle = width(MenuBarLabel(module: .cpu, padded: true), stats: stats, settings: settings)

        #expect(wideCombined > narrowCombined)
        #expect(wideSingle > narrowSingle)
    }

    @Test func perModuleElementSpacingAffectsOnlyTargetModule() {
        let stats = SystemStats()
        let settings = AppSettings.shared
        let originalSensors = settings.options(.sensors).elementSpacing
        let originalCpu = settings.options(.cpu).elementSpacing
        let originalCpuStyle = settings.labelStyle(.cpu)
        let originalSensorsStyle = settings.labelStyle(.sensors)
        defer {
            settings.updateOptions(.sensors) { $0.elementSpacing = originalSensors }
            settings.updateOptions(.cpu) { $0.elementSpacing = originalCpu }
            settings.setLabelStyle(originalCpuStyle, for: .cpu)
            settings.setLabelStyle(originalSensorsStyle, for: .sensors)
        }

        settings.setLabelStyle(.standard, for: .cpu)
        settings.setLabelStyle(.iconAndValue, for: .sensors)
        settings.updateOptions(.sensors) { $0.elementSpacing = nil }
        settings.updateOptions(.cpu) { $0.elementSpacing = nil }

        let baseSensors = width(MenuBarLabel(module: .sensors), stats: stats, settings: settings)
        let baseCpu = width(MenuBarLabel(module: .cpu), stats: stats, settings: settings)

        settings.updateOptions(.sensors) { $0.elementSpacing = 10 }
        let wideSensors = width(MenuBarLabel(module: .sensors), stats: stats, settings: settings)
        let unchangedCpu = width(MenuBarLabel(module: .cpu), stats: stats, settings: settings)

        #expect(wideSensors > baseSensors)
        #expect(unchangedCpu == baseCpu)

        settings.updateOptions(.sensors) { $0.elementSpacing = nil }
        let resetSensors = width(MenuBarLabel(module: .sensors), stats: stats, settings: settings)
        #expect(resetSensors == baseSensors)
    }
}
