import { Modal, Pressable, StyleSheet, View } from 'react-native';
import AppText from './AppText';
import Button from './Button';
import { colors, radius, spacing } from '../theme';

export default function ConfirmDialog({ visible, title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', destructive, onConfirm, onCancel }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel="Dismiss dialog">
        <Pressable style={styles.dialog} onPress={() => {}} accessibilityViewIsModal>
          <AppText variant="h2" accessibilityRole="header">{title}</AppText>
          {message ? <AppText variant="small" style={styles.msg}>{message}</AppText> : null}
          <View style={styles.actions}>
            <Button title={confirmLabel} variant={destructive ? 'danger' : 'primary'} onPress={onConfirm} />
            <Button title={cancelLabel} variant="ghost" onPress={onCancel} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  dialog: { width: '100%', maxWidth: 400, backgroundColor: colors.card, borderRadius: radius.xl, padding: spacing.xxl },
  msg: { marginTop: spacing.sm },
  actions: { marginTop: spacing.xl, gap: spacing.sm },
});
