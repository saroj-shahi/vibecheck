import CoreBluetooth
import Foundation
import IOKit

struct DeviceBattery: Identifiable, Sendable {
    var id: String { name }
    let name: String
    let kind: String?            // "Mouse", "Keyboard", "Headset", ...
    /// One or more levels, e.g. [("", 80)] or [("L", 90), ("R", 85), ("Case", 40)]. Empty if unknown.
    var levels: [(label: String, percent: Int)]

    var lowest: Int? { levels.map(\.percent).min() }

    var symbol: String {
        switch kind?.lowercased() ?? "" {
        case let k where k.contains("mouse"): "computermouse"
        case let k where k.contains("keyboard"): "keyboard"
        case let k where k.contains("trackpad"): "rectangle.and.hand.point.up.left"
        case let k where k.contains("headset") || k.contains("headphone"): "headphones"
        default:
            name.localizedCaseInsensitiveContains("airpods") ? "airpodspro" : "dot.radiowaves.left.and.right"
        }
    }

    /// SF Symbol representing a battery percentage (0…100).
    nonisolated static func batterySymbol(for percent: Int) -> String {
        switch percent {
        case ..<13: "battery.0percent"
        case 13..<38: "battery.25percent"
        case 38..<63: "battery.50percent"
        case 63..<88: "battery.75percent"
        default: "battery.100percent"
        }
    }
}

/// Battery levels of connected Bluetooth accessories (Apple keyboards/mice/trackpads, AirPods, headsets,
/// and BLE peripherals that expose the standard GATT Battery Service 0x180F / 0x2A19).
enum DeviceBatteryMonitor {
    static func fetch() async -> [DeviceBattery] {
        var devices = await withCheckedContinuation { continuation in
            DispatchQueue.global(qos: .utility).async {
                continuation.resume(returning: read())
            }
        }
        // Only query BLE GATT Battery Service when Bluetooth permission is already granted (never prompt)
        // and at least one connected device is missing a battery reading.
        if CBManager.authorization == .allowedAlways, devices.contains(where: { $0.levels.isEmpty }) {
            let bleLevels = await BLEBatteryReader.fetch()
            if !bleLevels.isEmpty {
                devices = mergeBLELevels(bleLevels, into: devices)
            }
        }
        return devices
    }

    /// Pure merge helper: fills in empty battery levels from BLE GATT readings matched by normalized name.
    nonisolated static func mergeBLELevels(_ bleLevels: [String: Int], into devices: [DeviceBattery]) -> [DeviceBattery] {
        let normalized = Dictionary(uniqueKeysWithValues: bleLevels.map {
            ($0.key.trimmingCharacters(in: .whitespacesAndNewlines).lowercased(), $0.value)
        })
        return devices.map { device in
            guard device.levels.isEmpty else { return device }
            let key = device.name.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
            if let percent = normalized[key] {
                var updated = device
                updated.levels = [("", percent)]
                return updated
            }
            return device
        }
    }

    private static func read() -> [DeviceBattery] {
        var devices: [String: DeviceBattery] = [:]
        for device in profilerDevices() { devices[device.name] = device }
        // HID services carry live levels for Apple & HID input devices; prefer them when present.
        for device in hidDevices() {
            if var existing = devices[device.name], !device.levels.isEmpty {
                existing.levels = device.levels
                devices[device.name] = existing
            } else if devices[device.name] == nil {
                devices[device.name] = device
            }
        }
        return devices.values.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
    }

    private static func hidDevices() -> [DeviceBattery] {
        var byName: [String: DeviceBattery] = [:]
        for className in ["AppleDeviceManagementHIDEventService", "IOHIDDevice"] {
            var iterator: io_iterator_t = 0
            guard IOServiceGetMatchingServices(kIOMainPortDefault, IOServiceMatching(className),
                                               &iterator) == KERN_SUCCESS else { continue }
            defer { IOObjectRelease(iterator) }
            var service = IOIteratorNext(iterator)
            while service != 0 {
                defer { IOObjectRelease(service); service = IOIteratorNext(iterator) }
                func property(_ key: String) -> Any? {
                    IORegistryEntryCreateCFProperty(service, key as CFString, kCFAllocatorDefault, 0)?.takeRetainedValue()
                }
                guard let percent = (property("BatteryPercent") as? NSNumber)?.intValue,
                      (0...100).contains(percent),
                      let rawName = property("Product") as? String else { continue }
                let name = rawName.trimmingCharacters(in: .whitespacesAndNewlines)
                guard !name.isEmpty, !name.localizedCaseInsensitiveContains("internal") else { continue }
                let kind = ["Keyboard", "Mouse", "Trackpad"].first { name.localizedCaseInsensitiveContains($0) }
                byName[name] = DeviceBattery(name: name, kind: kind, levels: [("", percent)])
            }
        }
        return Array(byName.values)
    }

    private static func profilerDevices() -> [DeviceBattery] {
        let process = Process()
        process.executableURL = URL(fileURLWithPath: "/usr/sbin/system_profiler")
        process.arguments = ["SPBluetoothDataType", "-json", "-detailLevel", "basic"]
        let pipe = Pipe()
        process.standardOutput = pipe
        process.standardError = FileHandle.nullDevice
        do { try process.run() } catch { return [] }
        let data = pipe.fileHandleForReading.readDataToEndOfFile()
        process.waitUntilExit()

        guard let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let controller = (json["SPBluetoothDataType"] as? [[String: Any]])?.first,
              let connected = controller["device_connected"] as? [[String: Any]] else { return [] }

        let labelled = [("device_batteryLevelMain", ""), ("device_batteryLevel", ""),
                        ("device_batteryLevelLeft", "L"), ("device_batteryLevelRight", "R"),
                        ("device_batteryLevelCase", "Case")]
        return connected.flatMap { entry in
            entry.compactMap { name, value -> DeviceBattery? in
                guard let props = value as? [String: Any] else { return nil }
                let levels = labelled.compactMap { key, label -> (String, Int)? in
                    guard let text = props[key] as? String,
                          let percent = Int(text.trimmingCharacters(in: CharacterSet(charactersIn: "% "))) else { return nil }
                    return (label, percent)
                }
                return DeviceBattery(name: name.trimmingCharacters(in: .whitespaces),
                                     kind: props["device_minorType"] as? String, levels: levels)
            }
        }
    }
}

/// Reads the standard Bluetooth SIG Battery Service (0x180F / characteristic 0x2A19) from currently
/// connected BLE peripherals (e.g., Logitech MX Master / MX Keys, BLE keyboards, headphones).
/// Only runs when Bluetooth permission is already `.allowedAlways`; never prompts.
private final class BLEBatteryReader: NSObject, CBCentralManagerDelegate, CBPeripheralDelegate, @unchecked Sendable {
    private static var batteryServiceUUID: CBUUID { CBUUID(string: "180F") }
    private static var batteryLevelUUID: CBUUID { CBUUID(string: "2A19") }

    private let queue = DispatchQueue(label: "vibecheck.ble.battery")
    private var central: CBCentralManager!
    private var pending: [UUID: CBPeripheral] = [:]
    private var results: [String: Int] = [:]
    private var continuation: CheckedContinuation<[String: Int], Never>?
    private var finished = false

    static func fetch(timeout: TimeInterval = 2.5) async -> [String: Int] {
        guard CBManager.authorization == .allowedAlways else { return [:] }
        let reader = BLEBatteryReader()
        return await withCheckedContinuation { continuation in
            reader.start(timeout: timeout, continuation: continuation)
        }
    }

    private func start(timeout: TimeInterval, continuation: CheckedContinuation<[String: Int], Never>) {
        self.continuation = continuation
        central = CBCentralManager(delegate: self, queue: queue, options: [CBCentralManagerOptionShowPowerAlertKey: false])
        queue.asyncAfter(deadline: .now() + timeout) { [weak self] in
            self?.finish()
        }
    }

    private func finish() {
        guard !finished else { return }
        finished = true
        for peripheral in pending.values {
            peripheral.delegate = nil
            central.cancelPeripheralConnection(peripheral)
        }
        pending.removeAll()
        central.delegate = nil
        let out = results
        let cont = continuation
        continuation = nil
        cont?.resume(returning: out)
    }

    private func complete(_ peripheral: CBPeripheral) {
        peripheral.delegate = nil
        central.cancelPeripheralConnection(peripheral)
        pending.removeValue(forKey: peripheral.identifier)
        if pending.isEmpty { finish() }
    }

    func centralManagerDidUpdateState(_ central: CBCentralManager) {
        guard !finished else { return }
        guard central.state == .poweredOn else {
            finish()
            return
        }
        let connected = central.retrieveConnectedPeripherals(withServices: [Self.batteryServiceUUID])
        if connected.isEmpty {
            finish()
            return
        }
        for peripheral in connected {
            pending[peripheral.identifier] = peripheral
            peripheral.delegate = self
            central.connect(peripheral, options: nil)
        }
    }

    func centralManager(_ central: CBCentralManager, didConnect peripheral: CBPeripheral) {
        guard !finished else { return }
        peripheral.discoverServices([Self.batteryServiceUUID])
    }

    func centralManager(_ central: CBCentralManager, didFailToConnect peripheral: CBPeripheral, error: Error?) {
        guard !finished else { return }
        complete(peripheral)
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: Error?) {
        guard !finished else { return }
        guard let service = peripheral.services?.first(where: { $0.uuid == Self.batteryServiceUUID }) else {
            complete(peripheral)
            return
        }
        peripheral.discoverCharacteristics([Self.batteryLevelUUID], for: service)
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
        guard !finished else { return }
        guard let char = service.characteristics?.first(where: { $0.uuid == Self.batteryLevelUUID }) else {
            complete(peripheral)
            return
        }
        peripheral.readValue(for: char)
    }

    func peripheral(_ peripheral: CBPeripheral, didUpdateValueFor characteristic: CBCharacteristic, error: Error?) {
        guard !finished else { return }
        if error == nil, let byte = characteristic.value?.first, byte <= 100,
           let name = peripheral.name?.trimmingCharacters(in: .whitespacesAndNewlines), !name.isEmpty {
            results[name] = Int(byte)
        }
        complete(peripheral)
    }
}
