# IDX Data Manager Provider React native SDK

This guide provides detailed instructions for integrating and using the IDX Data Manager Provider SDK in your React native applications.

This SDK is designed to automatically add user audiences (targeting parameters) to ad requests. There are two approaches for audience calculation - native and via WebView connector.

1. The native approach is suitable when you display your content directly in the mobile application and know the required targeting parameters such as title, description, author, and others.

2. The WebView connector helps when you display your content inside a `WebView` and your content resides on a web page. In this case, the content data will be automatically processed by the Web SDK (which must be installed on the page you want to display in the WebView) and passed to the `DMPWebViewConnector`. This way, you can use this data on the native side of your application.

## Table of Contents

- [Requirements](#requirements)
- [Installation](#installation)
- [App configuration](#app-configuration)
- [Integration with DataManagerProvider](#integration-with-datamanager-provider)
- [Integration with DMPWebViewConnector](#integration-with-dmpwebviewconnector)
- [Author](#author)
- [Support](#support)
- [License](#license)

## Requirements

To integrate this SDK into your project, you need:

- React Native 0.75 or above
- Android 7.0 (API level 24) or above
- iOS 15.0+, with the Xcode version your React Native version requires
- Valid ProviderId from IDX

On React Native below 0.75, stay on `react-native-idx-dmp-sdk` 2.5.x.

## Installation

IdxDmpSdk is available through [Yarn][https://yarnpkg.com/package?name=react-native-idx-dmp-sdk]
```sh
yarn add react-native-idx-dmp-sdk
```

## App configuration

### iOS

Add these keys to your Info.plist file:

```xml
<key>NSUserTrackingUsageDescription</key>
<string>It makes our adwords more compatibility with your interests</string>

<key>NSLocationWhenInUseUsageDescription</key>
<string>It makes our adwords more compatibility with your location</string>
```

Run ```sh pod install``` in your ios directory

The iOS core of the SDK is a Swift package ([idx-dmp-sp-sdk](https://github.com/IDX-services/idx-dmp-sp-sdk)). React Native adds it to your Xcode workspace at `pod install`, and Xcode downloads it the next time the workspace is opened or built:

- The build machine (CI included) needs network access to github.com.
- A `Package.resolved` file appears in the `xcshareddata/swiftpm` folder of your app's `.xcworkspace`. Commit it, as you commit `Podfile.lock`.
- Your `Podfile` must call `react_native_post_install` in `post_install`, as the React Native template does.
- `pod install` prints a React Native warning that starts with `[SPM] WARNING!!!` and says that static linking might cause linker errors. It is expected and can be ignored: the SDK is tested with static libraries (the default), with `use_frameworks! :linkage => :static` and with `use_frameworks! :linkage => :dynamic`.

### Android

No any special actions are required

## Integration with DataManagerProvider

To use the SDK in your app, call `initSdk` function with your `ProviderId` (obtained from `IDX`). You must also specify your app name and version.

The SDK initializes asynchronously. While you can wait for the completion callback, you can immediately use other SDK methods. In this case, audience calculations will be based on previous data.

Audiences are calculated based on Page View events, which you can send when needed (e.g., when a user opens a new article). You control what data to include in each event.

The SDK returns an object containing the generated userId and collected audiences. To get targeted ads based on this data, pass this object as the `customTargeting` parameter of your Google ad request.

For integration testing:

- Handle errors in SDK initialization and event callbacks
- The object returned by `getCustomAdTargeting` should always contain data
- The dxseg key may be empty if no audiences matched, but `userId` will always be populated

```js
import {
  initSdk,
  sendEvent,
  getCustomAdTargeting,
  type AdTargetingData,
} from 'react-native-idx-dmp-sdk';

// ...

export default function App() {
  const [customTargeting, setCustomTargeting] = useState<AdTargetingData | null>(null)

  useEffect() {
    initSdk('Your Provider ID goes here', 'My react-native example app', 'v1.1.1').then(
      // Handle complete
    )
    .catch((err) => {
      // Handle error
    });
  }

  const handleSendEvent = React.useCallback(() => {
    sendEvent({
      url: "/examplePage", // Replace with the specific page URL or identifier
      title: "Example Page Title", // Replace with the specific page title
      domain: "your-domain.com", // Replace with your domain
      author: "author", // Replace with the author of the page
      category: "category", // Replace with the category of the page
      description: "This is an example page.", // Replace with the description of the page
      tags: "tag1, tag2, tag3", // Replace with the tags related to the page
    })
      .then(async () => {
        // Handle complete
        const result = await getCustomAdTargeting()
        setCustomTargeting(result)
      })
      .catch((err) => {
        // handle error
      });
  }, []);

  return (
    <GAMBannerAd
      requestOptions={{
        requestNonPersonalizedAdsOnly: true,
        customTargeting,
      }}
    />
  )
}
```

## Integration with DMPWebViewConnector

If your app uses `WebView` to display content but you want to request ads natively, use `DMPWebViewConnector`. Initialize it with your app name and version.

The connector automatically listens to events from the web page and provides access to audiences calculated by the web SDK. Use this data in your Google ad request.

If you have multiple webviews, you need to create a separate DMPWebViewConnector for each of them. DMPWebViewConnector is just a small bridge, so it has practically no overhead.

```js
import { WebView } from 'react-native-webview';
import { DMPWebViewConnector } from 'react-native-idx-dmp-sdk';

// ...

const webViewConnector1 = new DMPWebViewConnector(
  'My react-native example app',
  'v1.1.1'
);

const webViewConnector2 = new DMPWebViewConnector(
  'My react-native example app',
  'v1.1.1'
);

export default function App() {
  const handleGetAd = React.useCallback(() => {
    const customTargeting1: AdTargetingData = webViewConnector1.getCustomAdTargeting()
    const customTargeting2: AdTargetingData = webViewConnector2.getCustomAdTargeting()

    // Pass customTargeting to your Google Ad request options
  }, [])

  return (
    <>
      <WebView
        injectedJavaScriptBeforeContentLoaded={webViewConnector1.getSdkMetaData()}
        onMessage={webViewConnector1.handleMessage}
      />
      <WebView
        injectedJavaScriptBeforeContentLoaded={webViewConnector2.getSdkMetaData()}
        onMessage={webViewConnector2.handleMessage}
      />
    </>
  )
}
```

## Author

IDX LTD, https://www.id-x.co.il/

## Support

For support, report issues in the issue tracker or reach out through our designated support channels

## License

IdxDmpSdk is available under the MIT license. See the LICENSE file for more info.
