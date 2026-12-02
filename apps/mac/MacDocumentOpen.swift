import Capacitor
import UIKit
import UniformTypeIdentifiers

/// Finder can deliver a document before the reader has recovered its local library.
/// Keep each coordinated copy until the reader finishes importing it.
@objc(MacDocumentOpen)
final class MacDocumentOpen: CAPPlugin, CAPBridgedPlugin, UIDocumentPickerDelegate {
    static let shared = MacDocumentOpen()
    let identifier = "MacDocumentOpen"
    let jsName = "PhloemDocuments"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "nextDocument", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finishDocument", returnType: CAPPluginReturnPromise)
    ]

    private struct Document {
        let id: UUID
        let name: String
        let file: URL?
        let error: String?
    }

    private let staging = DispatchQueue(label: "phloem.mac.document-open", qos: .userInitiated)
    private var pending: [Document] = [] // Main queue only.

    @MainActor func presentPicker() {
        guard let presenter = bridge?.viewController, presenter.presentedViewController == nil else { return }
        let word = UTType(importedAs: "org.openxmlformats.wordprocessingml.document")
        let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.pdf, word])
        picker.allowsMultipleSelection = true
        picker.delegate = self
        presenter.present(picker, animated: true)
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        enqueue(urls)
    }

    func enqueue(_ urls: [URL]) {
        for url in urls where url.isFileURL && ["pdf", "docx"].contains(url.pathExtension.lowercased()) {
            let scoped = url.startAccessingSecurityScopedResource()
            staging.async {
                defer { if scoped { url.stopAccessingSecurityScopedResource() } }
                let id = UUID()
                let name = url.lastPathComponent
                let copy = FileManager.default.temporaryDirectory
                    .appendingPathComponent(id.uuidString).appendingPathExtension(url.pathExtension)
                var coordinationError: NSError?
                var copyError: Error?
                NSFileCoordinator().coordinate(readingItemAt: url, options: [], error: &coordinationError) { source in
                    do { try FileManager.default.copyItem(at: source, to: copy) }
                    catch { copyError = error }
                }
                let error = (copyError ?? coordinationError)?.localizedDescription
                if error != nil { try? FileManager.default.removeItem(at: copy) }
                let document = Document(id: id, name: name, file: error == nil ? copy : nil, error: error)
                DispatchQueue.main.async {
                    self.pending.append(document)
                    self.notifyListeners("documentAvailable", data: [:])
                }
            }
        }
    }

    @objc func nextDocument(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let next = self.pending.first else { call.resolve(); return }
            var result = ["id": next.id.uuidString, "name": next.name]
            if let file = next.file, let url = self.bridge?.portablePath(fromLocalURL: file) {
                result["url"] = url.absoluteString
            } else {
                result["error"] = next.error ?? "Phloem could not read the selected file."
            }
            call.resolve(result)
        }
    }

    @objc func finishDocument(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let next = self.pending.first, next.id.uuidString == call.getString("id") {
                self.pending.removeFirst()
                if let file = next.file { try? FileManager.default.removeItem(at: file) }
            }
            call.resolve()
        }
    }
}
