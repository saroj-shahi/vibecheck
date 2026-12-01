import AudioToolbox
import CoreAudio
import Foundation
import Observation

/// Slider levels (volume, brightness): clamping, percent text and symbols. Pure, for tests.
enum LevelMath {
    /// Clamps to 0…1; NaN becomes 0.
    nonisolated static func clamp(_ value: Double) -> Double {
        guard value.isFinite else { return value == .infinity ? 1 : 0 }
        return min(max(value, 0), 1)
    }

    /// Whole percent, 0…100.
    nonisolated static func percent(_ value: Double) -> Int {
        Int((clamp(value) * 100).rounded())
    }

    /// "42%". At most four characters, so the label's fixed-width slot never grows.
    nonisolated static func percentText(_ value: Double) -> String {
        "\(percent(value))%"
    }

    /// Speaker symbol for a volume level.
    nonisolated static func speakerSymbol(volume: Double, muted: Bool) -> String {
        let level = clamp(volume)
        if muted || level == 0 { return "speaker.slash.fill" }
        if level < 0.34 { return "speaker.wave.1.fill" }
        if level < 0.67 { return "speaker.wave.2.fill" }
        return "speaker.wave.3.fill"
    }

    /// VoiceOver value for the volume slider.
    nonisolated static func volumeSpoken(volume: Double, muted: Bool) -> String {
        let text = percentText(volume)
        return muted ? String(localized: "Muted, \(text)") : text
    }
}

/// One audio output device available on this Mac (built-in speakers, AirPods, external display, etc.).
struct AudioOutputDevice: Identifiable, Equatable, Sendable {
    let id: AudioDeviceID
    let name: String
    let transportType: UInt32
    let isDefault: Bool
    /// Output volume (0…1), or nil when this output does not expose a settable volume (e.g. HDMI/digital).
    var volume: Double?
    /// Mute state, or nil when this output does not expose a settable mute switch.
    var isMuted: Bool?

    var canSetVolume: Bool { volume != nil }
    var canMute: Bool { isMuted != nil }

    var symbol: String {
        Self.symbol(name: name, transportType: transportType)
    }

    nonisolated static func symbol(name: String, transportType: UInt32) -> String {
        let lower = name.lowercased()
        if lower.contains("airpods max") { return "airpodsmax" }
        if lower.contains("airpods pro") { return "airpodspro" }
        if lower.contains("airpods") { return "airpods.gen3" }
        if lower.contains("headphone") || lower.contains("headset") || lower.contains("beats")
            || lower.contains("bose") || lower.contains("sony") {
            return "headphones"
        }
        if lower.contains("homepod") { return "homepod.fill" }
        switch transportType {
        case kAudioDeviceTransportTypeBluetooth, kAudioDeviceTransportTypeBluetoothLE:
            return "headphones"
        case kAudioDeviceTransportTypeAirPlay:
            return "airplayaudio"
        case kAudioDeviceTransportTypeHDMI, kAudioDeviceTransportTypeDisplayPort:
            return "display"
        case kAudioDeviceTransportTypeUSB:
            return "hifispeaker.fill"
        case kAudioDeviceTransportTypeBuiltIn:
            return "laptopcomputer"
        default:
            return "speaker.wave.2.fill"
        }
    }
}

/// What the volume slider talks to; the real one is CoreAudio, tests inject a fake.
@MainActor
protocol VolumeBackend: AnyObject {
    /// Default output volume 0…1, or nil when there's no output or its volume can't be set
    /// (some HDMI and digital outputs).
    func readVolume() -> Double?
    /// Mute state, or nil when the device has no settable mute switch.
    func readMuted() -> Bool?
    @discardableResult func writeVolume(_ value: Double) -> Bool
    @discardableResult func writeMuted(_ muted: Bool) -> Bool
    /// Calls `onChange` (on the main thread) whenever the default output, device list, volume or mute changes.
    func startObserving(_ onChange: @escaping @MainActor () -> Void)
    func stopObserving()

    /// All available audio output devices with their current volume and mute states.
    func listOutputDevices() -> [AudioOutputDevice]
    @discardableResult func setDefaultOutputDevice(_ id: AudioDeviceID) -> Bool
    @discardableResult func writeVolume(_ value: Double, for id: AudioDeviceID) -> Bool
    @discardableResult func writeMuted(_ muted: Bool, for id: AudioDeviceID) -> Bool
}

extension VolumeBackend {
    func listOutputDevices() -> [AudioOutputDevice] { [] }
    @discardableResult func setDefaultOutputDevice(_ id: AudioDeviceID) -> Bool { false }
    @discardableResult func writeVolume(_ value: Double, for id: AudioDeviceID) -> Bool { false }
    @discardableResult func writeMuted(_ muted: Bool, for id: AudioDeviceID) -> Bool { false }
}

/// Output volume, mute, and available output devices for the deck's Sound controls.
@MainActor
@Observable
final class SystemVolume {
    static let shared = SystemVolume(backend: CoreAudioVolume())

    /// False hides the default slider: no output device, or its volume can't be set.
    private(set) var isAvailable = false
    private(set) var volume: Double = 0
    private(set) var isMuted = false
    /// The default device has a mute switch we can flip (otherwise the speaker icon is decoration only).
    private(set) var canMute = false
    /// All available audio output devices, sorted alphabetically.
    private(set) var outputs: [AudioOutputDevice] = []
    /// The currently active default output device, if known.
    var defaultOutput: AudioOutputDevice? { outputs.first(where: \.isDefault) }
    /// True while the default slider is being dragged: device updates are ignored so the knob doesn't jump.
    var isEditing = false
    /// Set while a specific output device's slider is being dragged.
    var editingDeviceID: AudioDeviceID?

    @ObservationIgnored private let backend: VolumeBackend
    @ObservationIgnored private var observing = false

    init(backend: VolumeBackend) {
        self.backend = backend
    }

    func refresh() {
        var latestOutputs = backend.listOutputDevices()
        // Keep the locally dragged slider value stable while a per-device slider is mid-drag.
        if let editingID = editingDeviceID,
           let existing = outputs.first(where: { $0.id == editingID }),
           let idx = latestOutputs.firstIndex(where: { $0.id == editingID }) {
            latestOutputs[idx].volume = existing.volume
        }
        outputs = latestOutputs

        guard let level = backend.readVolume() else {
            isAvailable = false
            canMute = false
            isMuted = false
            return
        }
        isAvailable = true
        if !isEditing { volume = LevelMath.clamp(level) }
        let muted = backend.readMuted()
        canMute = muted != nil
        isMuted = muted ?? false
    }

    /// Sets the default output volume (clamped). Moving the slider up unmutes, like the volume keys do.
    func setVolume(_ value: Double) {
        let level = LevelMath.clamp(value)
        // A drag reports every pixel; only a change of a whole percent is worth a CoreAudio write.
        guard (level * 100).rounded() != (volume * 100).rounded() || level == 0 || level == 1 else { return }
        volume = level
        if isMuted, canMute, level > 0, backend.writeMuted(false) { isMuted = false }
        backend.writeVolume(level)
        if let idx = outputs.firstIndex(where: \.isDefault) {
            outputs[idx].volume = level
            if !isMuted, outputs[idx].isMuted == true { outputs[idx].isMuted = false }
        }
    }

    func toggleMute() {
        guard canMute else { return }
        if backend.writeMuted(!isMuted) {
            isMuted.toggle()
            if let idx = outputs.firstIndex(where: \.isDefault) {
                outputs[idx].isMuted = isMuted
            }
        }
    }

    /// Switches the Mac's default audio output device.
    func selectOutput(_ id: AudioDeviceID) {
        guard defaultOutput?.id != id else { return }
        if backend.setDefaultOutputDevice(id) {
            refresh()
        }
    }

    /// Sets volume (clamped) for a specific output device, unmuting it when raising above 0.
    func setVolume(_ value: Double, for id: AudioDeviceID) {
        guard let idx = outputs.firstIndex(where: { $0.id == id }), let current = outputs[idx].volume else { return }
        let level = LevelMath.clamp(value)
        guard (level * 100).rounded() != (current * 100).rounded() || level == 0 || level == 1 else { return }
        outputs[idx].volume = level
        if outputs[idx].isMuted == true, level > 0, backend.writeMuted(false, for: id) {
            outputs[idx].isMuted = false
        }
        backend.writeVolume(level, for: id)
        if outputs[idx].isDefault {
            volume = level
            if let muted = outputs[idx].isMuted { isMuted = muted }
        }
    }

    /// Flips mute on a specific output device.
    func toggleMute(for id: AudioDeviceID) {
        guard let idx = outputs.firstIndex(where: { $0.id == id }), let currentMuted = outputs[idx].isMuted else { return }
        let next = !currentMuted
        if backend.writeMuted(next, for: id) {
            outputs[idx].isMuted = next
            if outputs[idx].isDefault { isMuted = next }
        }
    }

    /// Starts listening for changes (idempotent). No polling: CoreAudio calls back.
    func start() {
        refresh()
        guard !observing else { return }
        observing = true
        backend.startObserving { [weak self] in
            // Our own writes during a drag echo back here; the knob already shows them.
            guard let self, !self.isEditing, self.editingDeviceID == nil else { return }
            self.refresh()
        }
    }

    func stop() {
        // Closing the deck mid-drag never reports the end of editing; don't stay stuck ignoring updates.
        isEditing = false
        editingDeviceID = nil
        guard observing else { return }
        observing = false
        backend.stopObserving()
    }
}

/// The default output device through CoreAudio. `VirtualMainVolume` is the same control as the volume
/// keys: it covers devices whose volume lives on separate channels.
@MainActor
final class CoreAudioVolume: VolumeBackend {
    private var device: AudioDeviceID?
    private var systemListener: AudioObjectPropertyListenerBlock?
    private var devicesListener: AudioObjectPropertyListenerBlock?
    private var deviceListener: AudioObjectPropertyListenerBlock?
    private var onChange: (@MainActor () -> Void)?

    private static let defaultOutputAddress = AudioObjectPropertyAddress(
        mSelector: kAudioHardwarePropertyDefaultOutputDevice,
        mScope: kAudioObjectPropertyScopeGlobal,
        mElement: kAudioObjectPropertyElementMain)

    private static let devicesAddress = AudioObjectPropertyAddress(
        mSelector: kAudioHardwarePropertyDevices,
        mScope: kAudioObjectPropertyScopeGlobal,
        mElement: kAudioObjectPropertyElementMain)

    private static func outputAddress(_ selector: AudioObjectPropertySelector) -> AudioObjectPropertyAddress {
        AudioObjectPropertyAddress(mSelector: selector, mScope: kAudioDevicePropertyScopeOutput,
                                   mElement: kAudioObjectPropertyElementMain)
    }

    private static var volumeSelector: AudioObjectPropertySelector { kAudioHardwareServiceDeviceProperty_VirtualMainVolume }

    private static func defaultOutputDevice() -> AudioDeviceID? {
        var address = defaultOutputAddress
        var device = AudioDeviceID(kAudioObjectUnknown)
        var size = UInt32(MemoryLayout<AudioDeviceID>.size)
        let status = AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &address, 0, nil, &size, &device)
        return status == noErr && device != kAudioObjectUnknown ? device : nil
    }

    private static func isSettable(_ device: AudioDeviceID, _ selector: AudioObjectPropertySelector) -> Bool {
        var address = outputAddress(selector)
        guard AudioObjectHasProperty(device, &address) else { return false }
        var settable: DarwinBoolean = false
        return AudioObjectIsPropertySettable(device, &address, &settable) == noErr && settable.boolValue
    }

    private static func hasOutputStreams(_ device: AudioDeviceID) -> Bool {
        var address = outputAddress(kAudioDevicePropertyStreamConfiguration)
        var size: UInt32 = 0
        guard AudioObjectGetPropertyDataSize(device, &address, 0, nil, &size) == noErr, size > 0 else { return false }
        let raw = UnsafeMutableRawPointer.allocate(byteCount: Int(size), alignment: MemoryLayout<AudioBufferList>.alignment)
        defer { raw.deallocate() }
        guard AudioObjectGetPropertyData(device, &address, 0, nil, &size, raw) == noErr else { return false }
        let buffers = UnsafeMutableAudioBufferListPointer(raw.assumingMemoryBound(to: AudioBufferList.self))
        return buffers.contains { $0.mNumberChannels > 0 }
    }

    private static func isHiddenDevice(_ device: AudioDeviceID) -> Bool {
        var address = AudioObjectPropertyAddress(
            mSelector: kAudioDevicePropertyIsHidden,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain)
        guard AudioObjectHasProperty(device, &address) else { return false }
        var hidden: UInt32 = 0
        var size = UInt32(MemoryLayout<UInt32>.size)
        return AudioObjectGetPropertyData(device, &address, 0, nil, &size, &hidden) == noErr && hidden != 0
    }

    private static func deviceName(_ device: AudioDeviceID) -> String? {
        var address = AudioObjectPropertyAddress(
            mSelector: kAudioObjectPropertyName,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain)
        var unmanaged: Unmanaged<CFString>?
        var size = UInt32(MemoryLayout<Unmanaged<CFString>?>.size)
        guard AudioObjectGetPropertyData(device, &address, 0, nil, &size, &unmanaged) == noErr,
              let name = unmanaged?.takeRetainedValue() as String? else { return nil }
        return name
    }

    private static func transportType(_ device: AudioDeviceID) -> UInt32 {
        var address = AudioObjectPropertyAddress(
            mSelector: kAudioDevicePropertyTransportType,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain)
        var transport: UInt32 = kAudioDeviceTransportTypeUnknown
        var size = UInt32(MemoryLayout<UInt32>.size)
        _ = AudioObjectGetPropertyData(device, &address, 0, nil, &size, &transport)
        return transport
    }

    private static func readVolume(for device: AudioDeviceID) -> Double? {
        guard isSettable(device, volumeSelector) else { return nil }
        var address = outputAddress(volumeSelector)
        var value: Float32 = 0
        var size = UInt32(MemoryLayout<Float32>.size)
        guard AudioObjectGetPropertyData(device, &address, 0, nil, &size, &value) == noErr else { return nil }
        return Double(value)
    }

    private static func readMuted(for device: AudioDeviceID) -> Bool? {
        guard isSettable(device, kAudioDevicePropertyMute) else { return nil }
        var address = outputAddress(kAudioDevicePropertyMute)
        var value: UInt32 = 0
        var size = UInt32(MemoryLayout<UInt32>.size)
        guard AudioObjectGetPropertyData(device, &address, 0, nil, &size, &value) == noErr else { return nil }
        return value != 0
    }

    func readVolume() -> Double? {
        guard let device = Self.defaultOutputDevice() else { return nil }
        return Self.readVolume(for: device)
    }

    func readMuted() -> Bool? {
        guard let device = Self.defaultOutputDevice() else { return nil }
        return Self.readMuted(for: device)
    }

    func writeVolume(_ value: Double) -> Bool {
        guard let device = Self.defaultOutputDevice() else { return false }
        return writeVolume(value, for: device)
    }

    func writeMuted(_ muted: Bool) -> Bool {
        guard let device = Self.defaultOutputDevice() else { return false }
        return writeMuted(muted, for: device)
    }

    func writeVolume(_ value: Double, for id: AudioDeviceID) -> Bool {
        var address = Self.outputAddress(Self.volumeSelector)
        var v = Float32(LevelMath.clamp(value))
        return AudioObjectSetPropertyData(id, &address, 0, nil, UInt32(MemoryLayout<Float32>.size), &v) == noErr
    }

    func writeMuted(_ muted: Bool, for id: AudioDeviceID) -> Bool {
        var address = Self.outputAddress(kAudioDevicePropertyMute)
        var v: UInt32 = muted ? 1 : 0
        return AudioObjectSetPropertyData(id, &address, 0, nil, UInt32(MemoryLayout<UInt32>.size), &v) == noErr
    }

    func listOutputDevices() -> [AudioOutputDevice] {
        var address = Self.devicesAddress
        var size: UInt32 = 0
        guard AudioObjectGetPropertyDataSize(AudioObjectID(kAudioObjectSystemObject), &address, 0, nil, &size) == noErr,
              size > 0 else { return [] }
        let count = Int(size) / MemoryLayout<AudioDeviceID>.size
        var ids = Array(repeating: AudioDeviceID(kAudioObjectUnknown), count: count)
        guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &address, 0, nil, &size, &ids) == noErr else {
            return []
        }
        let defaultID = Self.defaultOutputDevice()
        return ids.compactMap { id -> AudioOutputDevice? in
            guard id != kAudioObjectUnknown, !Self.isHiddenDevice(id), Self.hasOutputStreams(id),
                  let name = Self.deviceName(id), !name.isEmpty else { return nil }
            return AudioOutputDevice(
                id: id,
                name: name,
                transportType: Self.transportType(id),
                isDefault: id == defaultID,
                volume: Self.readVolume(for: id),
                isMuted: Self.readMuted(for: id)
            )
        }
        .sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
    }

    func setDefaultOutputDevice(_ id: AudioDeviceID) -> Bool {
        var address = Self.defaultOutputAddress
        var target = id
        return AudioObjectSetPropertyData(
            AudioObjectID(kAudioObjectSystemObject), &address, 0, nil,
            UInt32(MemoryLayout<AudioDeviceID>.size), &target
        ) == noErr
    }

    // MARK: Listeners

    func startObserving(_ onChange: @escaping @MainActor () -> Void) {
        self.onChange = onChange
        let block: AudioObjectPropertyListenerBlock = { _, _ in
            MainActor.assumeIsolated { CoreAudioVolume.deviceChanged() }
        }
        var address = Self.defaultOutputAddress
        if AudioObjectAddPropertyListenerBlock(AudioObjectID(kAudioObjectSystemObject), &address, .main, block) == noErr {
            systemListener = block
        }
        let listBlock: AudioObjectPropertyListenerBlock = { _, _ in
            MainActor.assumeIsolated { CoreAudioVolume.deviceChanged() }
        }
        var listAddress = Self.devicesAddress
        if AudioObjectAddPropertyListenerBlock(AudioObjectID(kAudioObjectSystemObject), &listAddress, .main, listBlock) == noErr {
            devicesListener = listBlock
        }
        Self.current = self
        watchDevice()
    }

    func stopObserving() {
        unwatchDevice()
        if let block = systemListener {
            var address = Self.defaultOutputAddress
            AudioObjectRemovePropertyListenerBlock(AudioObjectID(kAudioObjectSystemObject), &address, .main, block)
            systemListener = nil
        }
        if let block = devicesListener {
            var listAddress = Self.devicesAddress
            AudioObjectRemovePropertyListenerBlock(AudioObjectID(kAudioObjectSystemObject), &listAddress, .main, block)
            devicesListener = nil
        }
        onChange = nil
        if Self.current === self { Self.current = nil }
    }

    /// The observing instance, so the listener blocks don't capture a main-actor object.
    private static weak var current: CoreAudioVolume?

    private static func deviceChanged() {
        guard let current else { return }
        current.watchDevice()
        current.onChange?()
    }

    private static func levelChanged() {
        current?.onChange?()
    }

    /// Moves the volume and mute listeners to the current default output.
    private func watchDevice() {
        let now = Self.defaultOutputDevice()
        guard now != device || deviceListener == nil else { return }
        unwatchDevice()
        guard let now else { return }
        let block: AudioObjectPropertyListenerBlock = { _, _ in
            MainActor.assumeIsolated { CoreAudioVolume.levelChanged() }
        }
        for selector in [Self.volumeSelector, kAudioDevicePropertyMute] {
            var address = Self.outputAddress(selector)
            guard AudioObjectHasProperty(now, &address) else { continue }
            AudioObjectAddPropertyListenerBlock(now, &address, .main, block)
        }
        device = now
        deviceListener = block
    }

    private func unwatchDevice() {
        if let device, let block = deviceListener {
            for selector in [Self.volumeSelector, kAudioDevicePropertyMute] {
                var address = Self.outputAddress(selector)
                guard AudioObjectHasProperty(device, &address) else { continue }
                AudioObjectRemovePropertyListenerBlock(device, &address, .main, block)
            }
        }
        device = nil
        deviceListener = nil
    }
}
