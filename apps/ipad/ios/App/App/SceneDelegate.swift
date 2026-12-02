import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        let window = UIWindow(windowScene: windowScene)
        #if targetEnvironment(macCatalyst)
        windowScene.title = "Phloem"
        if #available(macCatalyst 17.0, *) {
            windowScene.titlebar?.titleVisibility = .hidden
            windowScene.titlebar?.toolbar = nil
            window.rootViewController = MacReaderWindowController()
        } else {
            // Earlier systems handle dragging with the standard macOS title bar.
            let reader = PhloemBridgeViewController()
            reader.overrideUserInterfaceStyle = windowScene.traitCollection.userInterfaceStyle
            window.overrideUserInterfaceStyle = .light
            window.rootViewController = reader
        }
        #else
        window.rootViewController = PhloemBridgeViewController()
        #endif
        self.window = window
        window.makeKeyAndVisible()

        #if targetEnvironment(macCatalyst)
        MacDocumentOpen.shared.enqueue(connectionOptions.urlContexts.map(\.url))
        #endif
        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        #if targetEnvironment(macCatalyst)
        MacDocumentOpen.shared.enqueue(URLContexts.map(\.url))
        let remaining = URLContexts.filter { !$0.url.isFileURL }
        if !remaining.isEmpty { SceneDelegateProxy.shared.scene(scene, openURLContexts: remaining) }
        #else
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
        #endif
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

#if targetEnvironment(macCatalyst)
@available(macCatalyst 17.0, *)
private final class MacReaderWindowController: UIViewController {
    private let titleStrip = UIView()

    override func loadView() {
        let stack = UIStackView()
        stack.axis = .vertical
        view = stack

        titleStrip.backgroundColor = UIColor(red: 241/255, green: 238/255, blue: 229/255, alpha: 1)
        titleStrip.addInteraction(UIWindowSceneDragInteraction())
        stack.addArrangedSubview(titleStrip)

        let title = UILabel()
        title.text = "Phloem"
        title.font = .systemFont(ofSize: 15.5, weight: .regular)
        title.textColor = UIColor(red: 29/255, green: 30/255, blue: 32/255, alpha: 1)
        title.translatesAutoresizingMaskIntoConstraints = false
        titleStrip.addSubview(title)

        // This iPad-idiom Catalyst target scales UIKit points to 77% on Mac.
        // Leave room for the system's close, minimize and zoom controls.
        let height = titleStrip.heightAnchor.constraint(equalToConstant: 46)
        height.priority = .defaultHigh
        NSLayoutConstraint.activate([
            height,
            title.leftAnchor.constraint(equalTo: titleStrip.leftAnchor, constant: 112),
            title.centerYAnchor.constraint(equalTo: titleStrip.centerYAnchor)
        ])

        let reader = PhloemBridgeViewController()
        addChild(reader)
        stack.addArrangedSubview(reader.view)
        reader.didMove(toParent: self)
    }

    override func viewWillLayoutSubviews() {
        super.viewWillLayoutSubviews()
        titleStrip.isHidden = view.window?.windowScene?.isFullScreen == true
    }
}
#endif
