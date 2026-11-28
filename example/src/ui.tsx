import * as React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  Pressable,
  View,
} from 'react-native';

export const colors = {
  accent: '#0073cf',
  danger: '#dc3545',
  text: '#111111',
  muted: '#666666',
  border: '#bbbbbb',
  background: '#ffffff',
};

export function Screen({ children }: { children: React.ReactNode }) {
  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.screen}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

export function Button({
  title,
  onPress,
  danger,
  disabled,
}: {
  title: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      onAccessibilityTap={disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.button,
        danger ? styles.buttonDanger : null,
        disabled ? styles.buttonDisabled : null,
        pressed ? styles.buttonPressed : null,
      ]}
    >
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

export function Row({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

export function Field({
  placeholder,
  value,
  onChangeText,
}: {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
}) {
  return (
    <View>
      <Text style={styles.caption}>{placeholder}</Text>
      <TextInput
        style={styles.field}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        value={value}
        onChangeText={onChangeText}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  );
}

export function Label({
  children,
  mono,
  bold,
}: {
  children: React.ReactNode;
  mono?: boolean;
  bold?: boolean;
}) {
  return (
    <Text
      selectable
      style={[
        styles.label,
        mono ? styles.mono : null,
        bold ? styles.bold : null,
      ]}
    >
      {children}
    </Text>
  );
}

export const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  screen: { padding: 16, paddingBottom: 32 },
  section: { marginTop: 16 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 6,
  },
  button: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 42,
    marginTop: 6,
    paddingHorizontal: 8,
    backgroundColor: colors.accent,
    borderRadius: 6,
  },
  buttonDanger: { backgroundColor: colors.danger },
  buttonDisabled: { opacity: 0.5 },
  buttonPressed: { opacity: 0.7 },
  buttonText: { color: 'white', textAlign: 'center', fontSize: 15 },
  row: { flexDirection: 'row', gap: 8 },
  field: {
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    marginTop: 6,
    paddingVertical: 8,
    paddingHorizontal: 8,
    fontSize: 14,
  },
  caption: { color: colors.muted, fontSize: 12, marginTop: 6 },
  label: { color: colors.text, fontSize: 13, marginTop: 6 },
  mono: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 12,
  },
  bold: { fontWeight: 'bold' },
});
