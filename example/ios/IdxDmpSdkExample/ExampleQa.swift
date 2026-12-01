import AppTrackingTransparency
import CoreLocation
import Foundation
import OSLog
import React
import UIKit

@objc(ExampleQa)
final class ExampleQa: NSObject, CLLocationManagerDelegate {
  private static let sdkLogMarker = "[DMP monitoring"
  private static let maxLogLines = 200
  private static let providerIdKey = "example.providerId"

  private var locationManager: CLLocationManager?
  private var locationResolvers: [RCTPromiseResolveBlock] = []

  override init() {
    super.init()
    StderrCapture.shared.start()
  }

  @objc static func requiresMainQueueSetup() -> Bool { true }

  @objc func constantsToExport() -> [AnyHashable: Any] {
    let info = Bundle.main.infoDictionary
    let version = info?["CFBundleShortVersionString"] as? String ?? "?"
    let build = info?["CFBundleVersion"] as? String ?? "?"
    return [
      "env": (info?["DMPExampleEnv"] as? String) == "dev" ? "dev" : "prod",
      "eventApi": info?["DMPExampleEventApi"] as? String ?? "",
      "appVersion": "\(version) (\(build))",
      "savedProviderId": UserDefaults.standard.string(forKey: Self.providerIdKey) ?? "",
    ]
  }

  @objc func saveProviderId(_ providerId: String) {
    UserDefaults.standard.set(providerId, forKey: Self.providerIdKey)
  }

  @objc func copyToClipboard(_ text: String) {
    DispatchQueue.main.async { UIPasteboard.general.string = text }
  }

  @objc func readSdkLog(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    let captured = StderrCapture.shared.snapshot()
    if !captured.isEmpty {
      return resolve(captured)
    }
    guard #available(iOS 15.0, *) else {
      return reject("ELOG", "SDK log needs iOS 15+", nil)
    }
    DispatchQueue.global(qos: .userInitiated).async {
      do {
        let store = try OSLogStore(scope: .currentProcessIdentifier)
        let formatter = DateFormatter()
        formatter.dateFormat = "HH:mm:ss.SSS"
        let lines = try store.getEntries(at: store.position(timeIntervalSinceLatestBoot: 0))
          .compactMap { $0 as? OSLogEntryLog }
          .filter { $0.composedMessage.contains(Self.sdkLogMarker) }
          .map { "\(formatter.string(from: $0.date)) \($0.composedMessage)" }
        resolve(Array(lines.suffix(Self.maxLogLines)))
      } catch {
        reject("ELOG", error.localizedDescription, error)
      }
    }
  }

  @objc func requestAtt(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    guard #available(iOS 14.0, *) else { return resolve("not needed (iOS < 14)") }
    DispatchQueue.main.async {
      ATTrackingManager.requestTrackingAuthorization { _ in resolve(Self.attStatus()) }
    }
  }

  @objc func requestLocation(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      let manager = self.locationManager ?? CLLocationManager()
      manager.delegate = self
      self.locationManager = manager
      guard Self.locationStatus(manager) == "not determined" else {
        return resolve(Self.locationStatus(manager))
      }
      self.locationResolvers.append(resolve)
      manager.requestWhenInUseAuthorization()
    }
  }

  @objc func permissionStatus(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      resolve("ATT: \(Self.attStatus())\nLocation: \(Self.locationStatus(self.locationManager ?? CLLocationManager()))")
    }
  }

  func locationManager(_ manager: CLLocationManager, didChangeAuthorization status: CLAuthorizationStatus) {
    let current = Self.locationStatus(manager)
    guard current != "not determined" else { return }
    let resolvers = locationResolvers
    locationResolvers = []
    resolvers.forEach { $0(current) }
  }

  private static func attStatus() -> String {
    guard #available(iOS 14.0, *) else { return "not needed (iOS < 14)" }
    switch ATTrackingManager.trackingAuthorizationStatus {
    case .authorized: return "authorized"
    case .denied: return "denied"
    case .restricted: return "restricted"
    case .notDetermined: return "not determined"
    @unknown default: return "unknown"
    }
  }

  private static func locationStatus(_ manager: CLLocationManager) -> String {
    let status: CLAuthorizationStatus
    if #available(iOS 14.0, *) {
      status = manager.authorizationStatus
    } else {
      status = CLLocationManager.authorizationStatus()
    }
    switch status {
    case .notDetermined: return "not determined"
    case .restricted: return "restricted"
    case .denied: return "denied"
    case .authorizedAlways: return "authorized always"
    case .authorizedWhenInUse: return "authorized when in use"
    @unknown default: return "unknown"
    }
  }
}

final class StderrCapture {
  static let shared = StderrCapture()
  static let marker = "[DMP monitoring"
  static let maxLines = 200

  private let lock = NSLock()
  private let formatter: DateFormatter = {
    let formatter = DateFormatter()
    formatter.dateFormat = "HH:mm:ss.SSS"
    return formatter
  }()
  private var lines: [String] = []
  private var partial = ""
  private var reader: FileHandle?

  func start() {
    setenv("CFLOG_FORCE_STDERR", "1", 1)
    var fds: [Int32] = [0, 0]
    guard reader == nil, socketpair(AF_UNIX, SOCK_STREAM, 0, &fds) == 0 else { return }
    let original = dup(STDERR_FILENO)
    guard dup2(fds[1], STDERR_FILENO) >= 0 else { return }
    close(fds[1])
    let echo = original >= 0 ? FileHandle(fileDescriptor: original, closeOnDealloc: true) : nil
    let reader = FileHandle(fileDescriptor: fds[0], closeOnDealloc: true)
    reader.readabilityHandler = { [weak self] handle in
      let data = handle.availableData
      guard !data.isEmpty else { return }
      echo?.write(data)
      self?.append(String(decoding: data, as: UTF8.self))
    }
    self.reader = reader
  }

  func snapshot() -> [String] {
    lock.lock()
    defer { lock.unlock() }
    return lines
  }

  private func append(_ chunk: String) {
    let now = formatter.string(from: Date())
    lock.lock()
    defer { lock.unlock() }
    var parts = (partial + chunk).components(separatedBy: "\n")
    partial = parts.removeLast()
    for line in parts {
      if let start = line.range(of: Self.marker) {
        lines.append("\(now) \(line[start.lowerBound...])")
      }
    }
    if lines.count > Self.maxLines {
      lines.removeFirst(lines.count - Self.maxLines)
    }
  }
}
