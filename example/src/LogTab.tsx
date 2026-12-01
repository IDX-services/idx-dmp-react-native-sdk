import * as React from 'react';
import { NativeModules, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Label, Row, colors } from './ui';
import { readSdkLog, shortenLogLine } from './qa';

export function LogTab({ visible }: { visible: boolean }) {
  const [lines, setLines] = React.useState<string[]>([]);
  const [text, setText] = React.useState('');
  const scrollRef = React.useRef<React.ComponentRef<typeof ScrollView>>(null);

  const refresh = React.useCallback(() => {
    setText('Reading the log…');
    readSdkLog()
      .then((read) => {
        setLines(read);
        setText(
          read.length === 0
            ? 'No SDK log yet'
            : read.map(shortenLogLine).join('\n')
        );
        setTimeout(
          () => scrollRef.current?.scrollToEnd({ animated: false }),
          50
        );
      })
      .catch((error) =>
        setText(`Cannot read the log: ${error?.message ?? String(error)}`)
      );
  }, []);

  React.useEffect(() => {
    if (visible) {
      refresh();
    }
  }, [visible, refresh]);

  const copy = () => {
    NativeModules.ExampleQa?.copyToClipboard(lines.join('\n'));
    setText((current) => `Copied ${lines.length} lines\n${current}`);
  };

  return (
    <View style={styles.container}>
      <Row>
        <Button title="Refresh log" onPress={refresh} />
        <Button title="Copy log" onPress={copy} />
      </Row>
      <ScrollView ref={scrollRef} style={styles.log}>
        <Label mono>{text}</Label>
      </ScrollView>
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
  log: { flex: 1, marginTop: 8 },
});
