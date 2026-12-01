import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { DMPWebViewConnector } from 'react-native-idx-dmp-sdk';
import { Button, Field, Label, Row, colors } from './ui';
import { appVersion, describeTargeting } from './qa';

const DEFAULT_URL =
  'https://trmnlsnk.blogspot.com/2022/10/thrid-dmp.html?enableDmpPublisherDebug=true';

const connector = new DMPWebViewConnector('DMP RN', appVersion);

export function WebViewTab({ visible }: { visible: boolean }) {
  const webViewRef = React.useRef<WebView<object>>(null);
  const [url, setUrl] = React.useState(DEFAULT_URL);
  const [source, setSource] = React.useState<string | null>(null);
  const [pageText, setPageText] = React.useState('');
  const [targetingText, setTargetingText] = React.useState('');

  React.useEffect(() => {
    connector.onReady((script) => webViewRef.current?.injectJavaScript(script));
  }, []);

  React.useEffect(() => {
    if (visible && source === null) {
      setSource(DEFAULT_URL);
    }
  }, [visible, source]);

  const openUrl = () => {
    const trimmed = url.trim();
    if (!/^https?:\/\//.test(trimmed)) {
      setPageText('Page: not a valid URL');
      return;
    }
    if (trimmed === source) {
      webViewRef.current?.reload();
    } else {
      setSource(trimmed);
    }
  };

  const showTargeting = () => {
    setTargetingText(
      `Bridge targeting: ${describeTargeting(connector.getCustomAdTargeting())}`
    );
  };

  return (
    <View style={styles.container}>
      <Field placeholder="URL" value={url} onChangeText={setUrl} />
      <Row>
        <Button title="Open URL" onPress={openUrl} />
        <Button title="Show bridge targeting" onPress={showTargeting} />
      </Row>
      {pageText ? <Label>{pageText}</Label> : null}
      {targetingText ? <Label mono>{targetingText}</Label> : null}
      <View style={styles.webViewFrame}>
        {source ? (
          <WebView<object>
            ref={webViewRef}
            source={{ uri: source }}
            injectedJavaScriptBeforeContentLoaded={connector.getSdkMetaData()}
            onMessage={connector.handleMessage}
            onLoadStart={() => setPageText('Page: loading…')}
            onLoadEnd={(event) => {
              const { title, loading } = event.nativeEvent;
              if (!loading) {
                setPageText((text) =>
                  text.startsWith('Page: load failed')
                    ? text
                    : `Page: loaded ${title ?? ''}`
                );
              }
            }}
            onError={(event) =>
              setPageText(`Page: load failed: ${event.nativeEvent.description}`)
            }
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    paddingBottom: 0,
    backgroundColor: colors.background,
  },
  webViewFrame: {
    flex: 1,
    marginTop: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
