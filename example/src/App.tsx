import * as React from 'react';
import { StyleSheet, Text, Pressable, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import mobileAds from 'react-native-google-mobile-ads';
import { NativeTab } from './NativeTab';
import { ServerTab } from './ServerTab';
import { WebViewTab } from './WebViewTab';
import { LogTab } from './LogTab';
import { useSession } from './session';
import { colors } from './ui';

const TABS = ['Native', 'Server', 'WebView', 'Log'] as const;
type Tab = (typeof TABS)[number];

export default function App() {
  return (
    <SafeAreaProvider>
      <Tabs />
    </SafeAreaProvider>
  );
}

function Tabs() {
  const session = useSession();
  const [tab, setTab] = React.useState<Tab>('Native');

  React.useEffect(() => {
    mobileAds()
      .initialize()
      .catch(() => undefined);
  }, []);

  const page = (name: Tab, content: React.ReactNode) => (
    <View style={[styles.page, tab === name ? null : styles.hidden]}>
      {content}
    </View>
  );

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.pages}>
        {page('Native', <NativeTab session={session} />)}
        {page('Server', <ServerTab session={session} />)}
        {page('WebView', <WebViewTab visible={tab === 'WebView'} />)}
        {page('Log', <LogTab visible={tab === 'Log'} />)}
      </View>
      <View style={styles.tabBar}>
        {TABS.map((name) => (
          <Pressable
            key={name}
            accessibilityRole="tab"
            accessibilityLabel={name}
            style={styles.tab}
            onPress={() => setTab(name)}
            onAccessibilityTap={() => setTab(name)}
          >
            <Text
              style={[styles.tabText, tab === name ? styles.tabActive : null]}
            >
              {name}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  pages: { flex: 1 },
  page: { ...StyleSheet.absoluteFill },
  hidden: { display: 'none' },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: '#f7f7f7',
  },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabText: { fontSize: 15, color: colors.muted },
  tabActive: { color: colors.accent, fontWeight: 'bold' },
});
