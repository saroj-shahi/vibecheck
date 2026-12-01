import SwiftUI

/// Quick controls on the deck home. Row 1: three equal buttons, Mic mute, Bluetooth and Share Vibe Card.
/// Below: connected Bluetooth devices with battery, sound output selector + per-output volume sliders,
/// and display brightness slider. A toggle that fails shakes; its symbol swaps with a replace transition.
struct QuickTogglesView: View {
    @Environment(DeckModel.self) private var model
    @Environment(SystemStats.self) private var stats
    private let actions = QuickActions.shared
    private let volume = SystemVolume.shared
    private let brightness = DisplayBrightness.shared
    @State private var showSoundOutputs = false
    @State private var bluetoothDevicesCollapsed = false

    private var showsBluetoothDevices: Bool {
        actions.bluetoothOn != false && !stats.devices.isEmpty
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 8) {
                QuickChip(symbol: actions.isMicMuted ? "mic.slash.fill" : "mic.fill", label: "Mic", on: actions.isMicMuted,
                          spoken: actions.isMicMuted ? String(localized: "Microphone, muted") : String(localized: "Microphone, on"),
                          help: actions.isMicMuted ? "Unmute the microphone" : "Mute the microphone",
                          failTick: actions.failedToggle == .mic ? actions.failureTick : 0) { actions.toggleMic() }
                QuickChip(symbol: "dot.radiowaves.left.and.right", label: "Bluetooth", on: actions.bluetoothOn == true, filled: true,
                          spoken: BluetoothTap.spoken(poweredOn: actions.bluetoothOn),
                          help: actions.bluetoothOn == true ? "Turn Bluetooth off" : "Turn Bluetooth on",
                          failTick: actions.failedToggle == .bluetooth ? actions.failureTick : 0) { actions.toggleBluetooth() }
                QuickChip(symbol: "square.and.arrow.up", label: "Share", on: false,
                          spoken: String(localized: "Share Vibe Card"), help: "Share Vibe Card", failTick: 0) {
                    // Same as ⌘K → Share Vibe Card.
                    let stats = DeckCommands.stats
                    model.requestClose?()
                    VibeCardWindow.show(stats: stats)
                }
            }
            if showsBluetoothDevices {
                BluetoothDevicesCard(devices: stats.devices, collapsed: $bluetoothDevicesCollapsed)
            }
            if volume.isAvailable || !volume.outputs.isEmpty {
                SoundOutputCard(volume: volume, expanded: $showSoundOutputs)
            }
            if brightness.isAvailable {
                LevelRow(value: brightness.brightness, spokenLabel: String(localized: "Display brightness"),
                         spokenValue: LevelMath.percentText(brightness.brightness), dimmed: false,
                         set: { brightness.setBrightness($0) }, editing: { brightness.isEditing = $0 }) {
                    LevelIcon(symbol: brightness.brightness < 0.5 ? "sun.min.fill" : "sun.max.fill",
                              enabled: false, spoken: "", help: "Display brightness") {}
                }
            }
            if let message = actions.failure {
                Text(message)
                    .font(.system(size: 11))
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
                    .transition(.opacity)
            }
        }
        .animation(Deck.animation, value: actions.failure)
        .animation(Deck.animation, value: showSoundOutputs)
        .animation(Deck.animation, value: bluetoothDevicesCollapsed)
        .onAppear {
            actions.refresh()
            volume.start()
            brightness.refresh()
        }
        .onDisappear {
            volume.stop()
            brightness.isEditing = false
        }
    }
}

/// Connected Bluetooth devices with battery levels shown directly in the main deck modal.
private struct BluetoothDevicesCard: View {
    let devices: [DeviceBattery]
    @Binding var collapsed: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            Button {
                collapsed.toggle()
            } label: {
                HStack(spacing: 6) {
                    Image(systemName: "dot.radiowaves.left.and.right")
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(Color.accentColor)
                    Text("Bluetooth Devices")
                        .font(.system(size: 11, weight: .medium))
                        .foregroundStyle(.secondary)
                    Text("\(devices.count)")
                        .font(.system(size: 10, weight: .semibold).monospacedDigit())
                        .foregroundStyle(.tertiary)
                    Spacer()
                    Image(systemName: collapsed ? "chevron.right" : "chevron.down")
                        .font(.system(size: 9, weight: .semibold))
                        .foregroundStyle(.tertiary)
                }
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .help(collapsed ? "Show connected Bluetooth devices" : "Hide connected Bluetooth devices")

            if !collapsed {
                VStack(alignment: .leading, spacing: 4) {
                    ForEach(devices) { device in
                        HStack(spacing: 7) {
                            Image(systemName: device.symbol)
                                .font(.system(size: 11, weight: .medium))
                                .foregroundStyle(.secondary)
                                .frame(width: 16)
                            Text(device.name)
                                .font(.system(size: 11.5, weight: .medium))
                                .lineLimit(1)
                                .truncationMode(.tail)
                            Spacer(minLength: 6)
                            if device.levels.isEmpty {
                                Text("Connected")
                                    .font(.system(size: 10.5))
                                    .foregroundStyle(.tertiary)
                            } else {
                                HStack(spacing: 6) {
                                    ForEach(Array(device.levels.enumerated()), id: \.offset) { _, level in
                                        HStack(spacing: 3) {
                                            if !level.label.isEmpty {
                                                Text(level.label)
                                                    .font(.system(size: 10, weight: .medium))
                                                    .foregroundStyle(.tertiary)
                                            }
                                            Image(systemName: DeviceBattery.batterySymbol(for: level.percent))
                                                .font(.system(size: 11, weight: .medium))
                                                .foregroundStyle(Self.batteryColor(for: level.percent))
                                            Text("\(level.percent)%")
                                                .font(.system(size: 11, weight: .medium).monospacedDigit())
                                                .foregroundStyle(level.percent <= 15 ? Color.red : Color.secondary)
                                        }
                                    }
                                }
                            }
                        }
                        .accessibilityElement(children: .combine)
                    }
                }
            }
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 7)
        .background(RoundedRectangle(cornerRadius: 10, style: .continuous).fill(.quaternary.opacity(0.55)))
    }

    private static func batteryColor(for percent: Int) -> Color {
        if percent <= 15 { return .red }
        if percent <= 35 { return .orange }
        return .green
    }
}

/// Sound output header + active volume slider, expanding to switch outputs and adjust volume for each output.
private struct SoundOutputCard: View {
    let volume: SystemVolume
    @Binding var expanded: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            if let active = volume.defaultOutput {
                Button {
                    if !volume.outputs.isEmpty { expanded.toggle() }
                } label: {
                    HStack(spacing: 6) {
                        Image(systemName: active.symbol)
                            .font(.system(size: 10, weight: .semibold))
                            .foregroundStyle(.secondary)
                            .frame(width: 14)
                        Text(active.name)
                            .font(.system(size: 11, weight: .medium))
                            .foregroundStyle(.primary)
                            .lineLimit(1)
                            .truncationMode(.tail)
                        Spacer(minLength: 6)
                        if volume.outputs.count > 1 {
                            Text("\(volume.outputs.count)")
                                .font(.system(size: 10, weight: .semibold).monospacedDigit())
                                .foregroundStyle(.tertiary)
                        }
                        Image(systemName: expanded ? "chevron.up" : "chevron.down")
                            .font(.system(size: 9, weight: .semibold))
                            .foregroundStyle(.tertiary)
                    }
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .help(expanded ? "Hide sound outputs" : "Show sound outputs and per-device volume")
            }

            if expanded, !volume.outputs.isEmpty {
                VStack(alignment: .leading, spacing: 6) {
                    ForEach(volume.outputs) { output in
                        SoundOutputDeviceRow(output: output, volume: volume)
                    }
                }
                .padding(.top, 2)
            } else if volume.isAvailable {
                HStack(spacing: 8) {
                    LevelIcon(symbol: LevelMath.speakerSymbol(volume: volume.volume, muted: volume.isMuted),
                              enabled: volume.canMute,
                              spoken: volume.isMuted ? String(localized: "Unmute") : String(localized: "Mute"),
                              help: volume.isMuted ? "Unmute" : "Mute") { volume.toggleMute() }
                    Slider(value: Binding(get: { volume.volume }, set: { volume.setVolume($0) }), in: 0...1) { editing in
                        volume.isEditing = editing
                        if !editing { volume.refresh() }
                    }
                    .controlSize(.mini)
                    .opacity(volume.isMuted ? 0.5 : 1)
                    .accessibilityLabel(String(localized: "Volume"))
                    .accessibilityValue(LevelMath.volumeSpoken(volume: volume.volume, muted: volume.isMuted))
                    Text(LevelMath.percentText(volume.volume))
                        .font(.system(size: 11, weight: .medium).monospacedDigit())
                        .foregroundStyle(.secondary)
                        .frame(width: 34, alignment: .trailing)
                        .accessibilityHidden(true)
                }
            } else if volume.defaultOutput != nil {
                Text("Fixed volume output")
                    .font(.system(size: 10.5))
                    .foregroundStyle(.tertiary)
            }
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 7)
        .background(RoundedRectangle(cornerRadius: 10, style: .continuous).fill(.quaternary.opacity(0.55)))
    }
}

/// One sound output device row: click the name to make it active, and adjust its own volume/mute inline.
private struct SoundOutputDeviceRow: View {
    let output: AudioOutputDevice
    let volume: SystemVolume

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Button {
                volume.selectOutput(output.id)
            } label: {
                HStack(spacing: 6) {
                    Image(systemName: output.symbol)
                        .font(.system(size: 10.5, weight: .semibold))
                        .foregroundStyle(output.isDefault ? Color.accentColor : Color.secondary)
                        .frame(width: 16)
                    Text(output.name)
                        .font(.system(size: 11.5, weight: output.isDefault ? .semibold : .medium))
                        .foregroundStyle(output.isDefault ? Color.primary : Color.secondary)
                        .lineLimit(1)
                        .truncationMode(.tail)
                    Spacer(minLength: 6)
                    if output.isDefault {
                        Image(systemName: "checkmark")
                            .font(.system(size: 9.5, weight: .bold))
                            .foregroundStyle(Color.accentColor)
                    } else if !output.canSetVolume {
                        Text("Fixed")
                            .font(.system(size: 10))
                            .foregroundStyle(.tertiary)
                    }
                }
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .help(output.isDefault ? "Current sound output" : "Switch sound output to \(output.name)")

            if let level = output.volume {
                let muted = output.isMuted ?? false
                HStack(spacing: 8) {
                    LevelIcon(symbol: LevelMath.speakerSymbol(volume: level, muted: muted),
                              enabled: output.canMute,
                              spoken: muted ? String(localized: "Unmute \(output.name)") : String(localized: "Mute \(output.name)"),
                              help: muted ? "Unmute" : "Mute") { volume.toggleMute(for: output.id) }
                    Slider(value: Binding(get: { level }, set: { volume.setVolume($0, for: output.id) }), in: 0...1) { editing in
                        volume.editingDeviceID = editing ? output.id : nil
                        if !editing { volume.refresh() }
                    }
                    .controlSize(.mini)
                    .opacity(muted ? 0.5 : 1)
                    .accessibilityLabel(output.name)
                    .accessibilityValue(LevelMath.volumeSpoken(volume: level, muted: muted))
                    Text(LevelMath.percentText(level))
                        .font(.system(size: 10.5, weight: .medium).monospacedDigit())
                        .foregroundStyle(.secondary)
                        .frame(width: 34, alignment: .trailing)
                        .accessibilityHidden(true)
                }
            }
        }
        .padding(.vertical, 3)
        .padding(.horizontal, 6)
        .background(
            RoundedRectangle(cornerRadius: 7, style: .continuous)
                .fill(output.isDefault ? Color.accentColor.opacity(0.10) : Color.clear)
        )
    }
}

/// Compact slider row: icon, slider, value in a fixed-width slot ("100%" never widens it).
private struct LevelRow<Icon: View>: View {
    let value: Double
    let spokenLabel: String
    let spokenValue: String
    let dimmed: Bool
    let set: (Double) -> Void
    let editing: (Bool) -> Void
    @ViewBuilder let icon: () -> Icon

    var body: some View {
        HStack(spacing: 8) {
            icon()
            Slider(value: Binding(get: { value }, set: { set($0) }), in: 0...1) { isEditing in editing(isEditing) }
                .controlSize(.mini)
                .opacity(dimmed ? 0.5 : 1)
                .accessibilityLabel(spokenLabel)
                .accessibilityValue(spokenValue)
            Text(LevelMath.percentText(value))
                .font(.system(size: 11, weight: .medium).monospacedDigit())
                .foregroundStyle(.secondary)
                .frame(width: 34, alignment: .trailing)
                .accessibilityHidden(true)
        }
        .padding(.horizontal, 10)
        .frame(height: 30)
        .background(RoundedRectangle(cornerRadius: 10, style: .continuous).fill(.quaternary.opacity(0.55)))
    }
}

/// The row's leading symbol; a button when `enabled` (the speaker toggles mute).
private struct LevelIcon: View {
    let symbol: String
    let enabled: Bool
    let spoken: String
    let help: LocalizedStringKey
    let action: () -> Void

    var body: some View {
        let image = Image(systemName: symbol)
            .font(.system(size: 11, weight: .semibold))
            .contentTransition(.symbolEffect(.replace))
            .animation(Deck.reduceMotion ? nil : .default, value: symbol)
            .frame(width: 18, height: 18)
        if enabled {
            Button(action: action) { image.contentShape(Rectangle()) }
                .buttonStyle(.plain)
                .help(help)
                .accessibilityLabel(spoken)
        } else {
            image.foregroundStyle(.secondary).help(help).accessibilityHidden(true)
        }
    }
}

/// Horizontal shake: `amount` pt side to side, two swings per whole step of `progress`.
struct ShakeEffect: GeometryEffect {
    static let amount: CGFloat = 3
    static let duration = 0.24
    var progress: CGFloat
    var animatableData: CGFloat {
        get { progress }
        set { progress = newValue }
    }

    func effectValue(size: CGSize) -> ProjectionTransform {
        ProjectionTransform(CGAffineTransform(translationX: Self.amount * sin(progress * .pi * 4), y: 0))
    }
}

private struct QuickChip: View {
    let symbol: String
    let label: LocalizedStringKey
    let on: Bool
    /// On draws a solid accent fill with white text (Control Center style) instead of the light tint.
    var filled = false
    let spoken: String
    let help: LocalizedStringKey
    /// Changes whenever this toggle's action fails; 0 while it is not the one that failed.
    let failTick: Int
    let action: () -> Void
    @State private var shake: CGFloat = 0
    @State private var dimmed = false

    var body: some View {
        Button(action: action) {
            HStack(spacing: 4) {
                Image(systemName: symbol)
                    .font(.system(size: 11, weight: .semibold))
                    .contentTransition(.symbolEffect(.replace))
                    .animation(Deck.reduceMotion ? nil : .default, value: symbol)
                Text(label).font(.system(size: 11, weight: .medium)).lineLimit(1).minimumScaleFactor(0.85)
            }
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(QuickChipStyle(on: on, filled: filled))
        .modifier(ShakeEffect(progress: shake))
        .opacity(dimmed ? 0.35 : 1)
        .help(help)
        .accessibilityLabel(spoken)
        .onChange(of: failTick) { _, tick in
            guard tick != 0 else { return }
            if Deck.reduceMotion {
                // No motion: fade down and back up instead.
                withAnimation(.easeOut(duration: ShakeEffect.duration / 2)) { dimmed = true }
                Task {
                    try? await Task.sleep(for: .milliseconds(120))
                    withAnimation(.easeIn(duration: ShakeEffect.duration / 2)) { dimmed = false }
                }
            } else {
                shake = 0
                withAnimation(.linear(duration: ShakeEffect.duration)) { shake = 1 }
            }
        }
    }
}

/// Quiet chip matching the tile fill; tinted when the toggle is on, or solid accent with white text when `filled`.
private struct QuickChipStyle: ButtonStyle {
    let on: Bool
    var filled = false
    @Environment(\.isEnabled) private var enabled
    @State private var hovering = false

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .padding(.horizontal, 6)
            .frame(height: 30)
            .foregroundStyle(on ? (filled ? Color.white : Color.accentColor) : Color.primary)
            .background(
                RoundedRectangle(cornerRadius: 10, style: .continuous)
                    .fill(on ? AnyShapeStyle(Color.accentColor.opacity(filled ? (hovering ? 0.9 : 1) : 0.18))
                             : AnyShapeStyle(.quaternary.opacity(hovering ? 0.9 : 0.55)))
            )
            .contentShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
            .opacity(enabled ? 1 : 0.4)
            .scaleEffect(configuration.isPressed && !Deck.reduceMotion ? 0.97 : 1)
            .animation(.spring(response: 0.2, dampingFraction: 0.7), value: configuration.isPressed)
            .onHover { h in withAnimation(.easeOut(duration: 0.12)) { hovering = h } }
    }
}
