import Capacitor
import UIKit

final class AdventureViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(AdventureSharePlugin())
    }
}

@objc(AdventureSharePlugin)
final class AdventureSharePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "AdventureSharePlugin"
    let jsName = "AdventureShare"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "story", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "share", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "copy", returnType: CAPPluginReturnPromise)
    ]

    @objc func story(_ call: CAPPluginCall) {
        guard let appID = call.getString("appId"),
              appID.range(of: "^[0-9]+$", options: .regularExpression) != nil,
              let url = URL(string: "instagram-stories://share?source_application=\(appID)"),
              let background = decode(call, "background"),
              let sticker = decode(call, "sticker") else {
            call.reject("The Story configuration or images are missing.")
            return
        }
        DispatchQueue.main.async {
            guard UIApplication.shared.canOpenURL(url) else {
                call.reject("Instagram Story sharing is unavailable.")
                return
            }
            UIPasteboard.general.setItems([[
                "com.instagram.sharedSticker.backgroundImage": background,
                "com.instagram.sharedSticker.stickerImage": sticker
            ]], options: [.expirationDate: Date().addingTimeInterval(300)])
            UIApplication.shared.open(url) { opened in
                if opened { call.resolve() }
                else { call.reject("Could not open Instagram.") }
            }
        }
    }

    @objc func share(_ call: CAPPluginCall) {
        let items: [Any]
        if let text = call.getString("text"), let link = call.getString("url"), let url = URL(string: link) {
            items = [text, url]
        } else if let data = decode(call, "scorecard"), let image = UIImage(data: data) {
            items = [image]
        } else {
            call.reject("The scorecard or challenge link is missing.")
            return
        }
        DispatchQueue.main.async {
            guard let viewController = self.bridge?.viewController else {
                call.reject("Could not open the share sheet.")
                return
            }
            let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
            sheet.popoverPresentationController?.sourceView = viewController.view
            sheet.popoverPresentationController?.sourceRect = CGRect(
                x: viewController.view.bounds.midX, y: viewController.view.bounds.midY, width: 1, height: 1
            )
            sheet.completionWithItemsHandler = { _, _, _, error in
                if let error { call.reject(error.localizedDescription) }
                else { call.resolve() }
            }
            viewController.present(sheet, animated: true)
        }
    }

    @objc func copy(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            UIPasteboard.general.string = call.getString("text")
            call.resolve()
        }
    }

    private func decode(_ call: CAPPluginCall, _ key: String) -> Data? {
        call.getString(key).flatMap { Data(base64Encoded: $0) }
    }
}
