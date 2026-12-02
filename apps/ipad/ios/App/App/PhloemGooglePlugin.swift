import AuthenticationServices
import Capacitor
import CryptoKit
import Foundation
import Security
import StoreKit
import UIKit

/// Google Drive sign-in for the native reader. Google refuses OAuth inside embedded web
/// views, so the shared reader's Drive sync asks this plugin for an access token
/// instead of loading Google's web sign-in. The flow is OAuth 2.0 for installed apps:
/// authorization code with PKCE in ASWebAuthenticationSession, an iOS client ID (no
/// secret), and the drive.appdata scope only. The refresh token stays in Keychain on
/// this device; access tokens are handed to the web reader and never stored.
@objc(PhloemGooglePlugin)
final class PhloemGooglePlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
    let identifier = "PhloemGooglePlugin"
    let jsName = "PhloemGoogle"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getToken", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signOut", returnType: CAPPluginReturnPromise)
    ]

    private static let scope = "https://www.googleapis.com/auth/drive.appdata"
    private let credentials = GoogleDriveCredentials(service: "com.houfu72.phloem.google", account: "drive-refresh-token")
    private static let installMarkerKey = "phloem.google.install-marker.v1"
    private static let mainlandChinaStorefront = "CHN"

    private var authSession: ASWebAuthenticationSession?

    override func load() {
        super.load()
        #if !targetEnvironment(macCatalyst)
        // On iOS an uninstall removes the app container. Mac preferences can move independently of its Keychain.
        let defaults = UserDefaults.standard
        if !defaults.bool(forKey: Self.installMarkerKey) {
            do {
                _ = try credentials.remove()
                defaults.set(true, forKey: Self.installMarkerKey)
            } catch {
                // Protected storage can be unavailable before the first unlock.
            }
        }
        #endif
    }

    /// The iOS OAuth client ID from Info.plist (PhloemGoogleClientID). Empty means
    /// Drive is not set up for this build, and the reader keeps Drive hidden.
    private var clientID: String {
        (Bundle.main.object(forInfoDictionaryKey: "PhloemGoogleClientID") as? String)?
            .trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
    }

    /// Google's redirect for iOS clients is the reversed client ID as a URL scheme.
    private var redirectScheme: String {
        clientID.components(separatedBy: ".").reversed().joined(separator: ".")
    }

    private var redirectURI: String { redirectScheme + ":/oauth2redirect" }

    @objc func status(_ call: CAPPluginCall) {
        Task {
            let storefront = await Storefront.current
            let country = storefront?.countryCode.uppercased() ?? ""
            var result: [String: Any] = [
                "configured": !clientID.isEmpty,
                "regionAllowed": !country.isEmpty && country != Self.mainlandChinaStorefront,
                "countryCode": country
            ]
            do {
                result["signedIn"] = try credentials.read() != nil
            } catch {
                result["credentialUnavailable"] = true
            }
            call.resolve(result)
        }
    }

    @objc func getToken(_ call: CAPPluginCall) {
        guard !clientID.isEmpty else {
            call.reject("Google Drive is not set up in this build of Phloem.", "GDRIVE_NOT_CONFIGURED")
            return
        }
        let interactive = call.getBool("interactive") ?? false
        let hint = call.getString("hint") ?? ""
        Task { [weak self] in
            guard let self else { return }
            do {
                if let saved = try self.credentials.read() {
                    do {
                        let token = try await self.refresh(saved)
                        call.resolve(token)
                        return
                    } catch TokenError.revoked {
                        // A late failure must not remove a more recent sign-in.
                        guard try self.credentials.remove(ifMatching: saved) != nil else {
                            throw TokenError.failed("Google Drive sign-in changed. Try syncing again.")
                        }
                    } catch let error as GoogleDriveCredentials.Failure {
                        throw error
                    } catch {
                        call.reject(error.localizedDescription, "GDRIVE_REFRESH_FAILED")
                        return
                    }
                }
                guard interactive else {
                    call.reject("Sign in to Google Drive in Settings.", "GDRIVE_SIGN_IN_REQUIRED")
                    return
                }
                let token = try await self.signIn(hint: hint)
                call.resolve(token)
            } catch let error as GoogleDriveCredentials.Failure {
                call.reject(error.localizedDescription, "GDRIVE_KEYCHAIN_UNAVAILABLE")
            } catch TokenError.cancelled {
                call.reject("Google sign-in was cancelled.", "GDRIVE_CANCELLED")
            } catch {
                call.reject(error.localizedDescription, "GDRIVE_SIGN_IN_FAILED")
            }
        }
    }

    @objc func signOut(_ call: CAPPluginCall) {
        let token: String?
        do {
            token = try credentials.remove()
        } catch {
            call.reject(error.localizedDescription, "GDRIVE_KEYCHAIN_UNAVAILABLE")
            return
        }
        guard let token, var components = URLComponents(string: "https://oauth2.googleapis.com/revoke") else {
            call.resolve()
            return
        }
        components.queryItems = [URLQueryItem(name: "token", value: token)]
        var request = URLRequest(url: components.url!)
        request.httpMethod = "POST"
        request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        URLSession.shared.dataTask(with: request) { _, _, _ in call.resolve() }.resume()
    }

    // MARK: - OAuth

    private enum TokenError: LocalizedError {
        case cancelled
        case revoked
        case failed(String)

        var errorDescription: String? {
            switch self {
            case .cancelled: return "Google sign-in was cancelled."
            case .revoked: return "Google Drive access was removed. Sign in again in Settings."
            case .failed(let message): return message
            }
        }
    }

    private func signIn(hint: String) async throws -> [String: Any] {
        let verifier = Self.randomURLSafe(bytes: 32)
        let challenge = Self.base64URL(Data(SHA256.hash(data: Data(verifier.utf8))))
        let state = Self.randomURLSafe(bytes: 16)
        var components = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")!
        var items = [
            URLQueryItem(name: "client_id", value: clientID),
            URLQueryItem(name: "redirect_uri", value: redirectURI),
            URLQueryItem(name: "response_type", value: "code"),
            URLQueryItem(name: "access_type", value: "offline"),
            URLQueryItem(name: "prompt", value: "consent"),
            URLQueryItem(name: "scope", value: Self.scope),
            URLQueryItem(name: "code_challenge", value: challenge),
            URLQueryItem(name: "code_challenge_method", value: "S256"),
            URLQueryItem(name: "state", value: state)
        ]
        if !hint.isEmpty { items.append(URLQueryItem(name: "login_hint", value: hint)) }
        components.queryItems = items
        guard let authURL = components.url else { throw TokenError.failed("Google sign-in could not start.") }

        let callback = try await presentAuthSession(url: authURL)
        let returned = URLComponents(url: callback, resolvingAgainstBaseURL: false)?.queryItems ?? []
        func value(_ name: String) -> String? { returned.first { $0.name == name }?.value }
        if let error = value("error") {
            throw error == "access_denied" ? TokenError.cancelled : TokenError.failed("Google sign-in: \(error)")
        }
        guard value("state") == state, let code = value("code") else {
            throw TokenError.failed("Google sign-in returned an unexpected answer. Try again.")
        }
        return try await exchange([
            "grant_type": "authorization_code",
            "code": code,
            "code_verifier": verifier,
            "client_id": clientID,
            "redirect_uri": redirectURI
        ])
    }

    @MainActor
    private func presentAuthSession(url: URL) async throws -> URL {
        try await withCheckedThrowingContinuation { continuation in
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: redirectScheme) { [weak self] callback, error in
                self?.authSession = nil
                if let callback {
                    continuation.resume(returning: callback)
                } else if let error = error as? ASWebAuthenticationSessionError, error.code == .canceledLogin {
                    continuation.resume(throwing: TokenError.cancelled)
                } else {
                    continuation.resume(throwing: TokenError.failed(error?.localizedDescription ?? "Google sign-in failed."))
                }
            }
            session.presentationContextProvider = self
            session.prefersEphemeralWebBrowserSession = false
            authSession = session
            if !session.start() {
                authSession = nil
                continuation.resume(throwing: TokenError.failed("Google sign-in could not open."))
            }
        }
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }

    private func refresh(_ refreshToken: String) async throws -> [String: Any] {
        try await exchange([
            "grant_type": "refresh_token",
            "refresh_token": refreshToken,
            "client_id": clientID
        ])
    }

    /// Posts to Google's token endpoint, keeps any new refresh token in Keychain, and
    /// returns only what the reader needs.
    private func exchange(_ form: [String: String]) async throws -> [String: Any] {
        var request = URLRequest(url: URL(string: "https://oauth2.googleapis.com/token")!)
        request.httpMethod = "POST"
        request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        var allowed = CharacterSet.alphanumerics
        allowed.insert(charactersIn: "-._~")
        request.httpBody = form.map { key, value in
            "\(key)=\(value.addingPercentEncoding(withAllowedCharacters: allowed) ?? value)"
        }.joined(separator: "&").data(using: .utf8)

        let (data, response) = try await URLSession.shared.data(for: request)
        let body = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] ?? [:]
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard status == 200, let accessToken = body["access_token"] as? String else {
            let code = body["error"] as? String ?? "HTTP \(status)"
            if status == 400, code == "invalid_grant" { throw TokenError.revoked }
            let detail = body["error_description"] as? String
            NSLog("PhloemGoogle: token request failed: %@ %@", code, detail ?? "")
            throw TokenError.failed("Google refused the sign-in (\(code)\(detail.map { ": " + $0 } ?? "")).")
        }
        if let previous = form["refresh_token"] {
            try credentials.confirmRefresh(previous: previous, replacement: body["refresh_token"] as? String)
        } else {
            guard let newRefresh = body["refresh_token"] as? String, !newRefresh.isEmpty else {
                throw TokenError.failed("Google did not grant offline access. Connect again and allow access to Drive.")
            }
            try credentials.save(newRefresh)
            UserDefaults.standard.set(true, forKey: Self.installMarkerKey)
        }
        return [
            "accessToken": accessToken,
            "expiresIn": body["expires_in"] as? Int ?? 3600
        ]
    }

    // MARK: - Helpers

    private static func randomURLSafe(bytes count: Int) -> String {
        var bytes = [UInt8](repeating: 0, count: count)
        _ = SecRandomCopyBytes(kSecRandomDefault, count, &bytes)
        return base64URL(Data(bytes))
    }

    private static func base64URL(_ data: Data) -> String {
        data.base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }
}

/// Uses the same service, account and default access group as earlier releases.
final class GoogleDriveCredentials {
    struct Failure: LocalizedError {
        let status: OSStatus
        var errorDescription: String? {
            "Phloem could not access your Google Drive sign-in in Keychain (\(status))."
        }
    }

    private let query: [String: Any]
    private let lock = NSLock()

    init(service: String, account: String) {
        query = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account
        ]
    }

    func read() throws -> String? {
        lock.lock()
        defer { lock.unlock() }
        return try readLocked()
    }

    func save(_ token: String) throws {
        lock.lock()
        defer { lock.unlock() }
        try writeLocked(token)
    }

    func confirmRefresh(previous: String, replacement: String?) throws {
        lock.lock()
        defer { lock.unlock() }
        guard try readLocked() == previous else { throw Failure(status: errSecItemNotFound) }
        if let replacement, !replacement.isEmpty, replacement != previous {
            try writeLocked(replacement)
        }
    }

    func remove(ifMatching expected: String? = nil) throws -> String? {
        lock.lock()
        defer { lock.unlock() }
        guard let existing = try readLocked(), expected == nil || expected == existing else { return nil }
        let status = SecItemDelete(query as CFDictionary)
        guard status == errSecSuccess || status == errSecItemNotFound else { throw Failure(status: status) }
        return existing
    }

    private func readLocked() throws -> String? {
        var lookup = query
        lookup[kSecReturnData as String] = true
        lookup[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        let status = SecItemCopyMatching(lookup as CFDictionary, &item)
        if status == errSecItemNotFound { return nil }
        guard status == errSecSuccess else { throw Failure(status: status) }
        guard let bytes = item as? Data, let token = String(data: bytes, encoding: .utf8), !token.isEmpty else {
            throw Failure(status: errSecDecode)
        }
        return token
    }

    private func writeLocked(_ token: String) throws {
        let attributes: [String: Any] = [
            kSecValueData as String: Data(token.utf8),
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        ]
        var status = SecItemUpdate(query as CFDictionary, attributes as CFDictionary)
        if status == errSecItemNotFound {
            let newItem = query.merging(attributes) { _, value in value }
            status = SecItemAdd(newItem as CFDictionary, nil)
            if status == errSecDuplicateItem {
                status = SecItemUpdate(query as CFDictionary, attributes as CFDictionary)
            }
        }
        guard status == errSecSuccess else { throw Failure(status: status) }
    }
}
