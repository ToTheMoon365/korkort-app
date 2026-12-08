import { StyleSheet, Text, View } from 'react-native';

// The product name is not translated. Screens with texts in the four
// languages arrive with WP-009.
const productName = 'Kortklar';

export function StartScreen() {
  return (
    <View style={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        {productName}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  title: {
    color: '#111827',
    fontSize: 32,
    fontWeight: '700',
  },
});
