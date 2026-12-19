import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { AppText, Avatar, Card, Header, HeaderIconButton, Icon, ListRow, Screen, SectionHeader } from '../../components';
import { colors, spacing } from '../../theme';
import { useApp } from '../../context/AppContext';
import { formatShortDate, parseISODate } from '../../utils/date';

function DetailRow({ icon, label, value, last }) {
  return (
    <View style={[styles.detail, !last && styles.divider]}>
      <Icon name={icon} size={20} color={colors.textMuted} />
      <View style={{ flex: 1 }}>
        <AppText variant="caption">{label}</AppText>
        <AppText variant="smallStrong">{value || '—'}</AppText>
      </View>
    </View>
  );
}

// 17. Employee profile
export default function Profile() {
  const { user, profileStatus, loadProfile, photoUri, saveProfilePhoto, removeProfilePhoto } = useApp();
  const [photoMsg, setPhotoMsg] = useState(null);

  const pick = async (fromCamera) => {
    setPhotoMsg(null);
    try {
      const perm = fromCamera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { setPhotoMsg(fromCamera ? 'Camera permission is needed to take a photo.' : 'Photo access is needed to choose a picture.'); return; }
      const opts = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 };
      const res = fromCamera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled || !res.assets?.[0]?.uri) return;
      await saveProfilePhoto(res.assets[0].uri);
    } catch (e) {
      setPhotoMsg(`Could not save the photo: ${e.message || 'unknown error'}`);
    }
  };
  const changePhoto = () => {
    const buttons = [
      { text: 'Take photo', onPress: () => pick(true) },
      { text: 'Choose from gallery', onPress: () => pick(false) },
      ...(photoUri ? [{ text: 'Remove photo', style: 'destructive', onPress: removeProfilePhoto }] : []),
    ];
    Alert.alert('Profile photo', 'This photo is saved on this phone only. It is not sent to the HRMS.', buttons, { cancelable: true });
  };
  useEffect(() => { loadProfile(); }, [loadProfile]); // refresh details each time the tab is opened
  // Selfie check-in / face profile status (hidden for now)
  // const es = enrollment.state;
  // const face = es === 'approved' ? { title: 'Face profile', sub: 'Approved by HR', label: 'Approved', tone: 'success' }
  // : es === 'pending' ? { title: 'Face profile', sub: 'Awaiting HR approval', label: 'Pending', tone: 'warning' }
  // : es === 'rejected' ? { title: 'Face profile', sub: 'Not approved. Tap to take a new photo', label: 'Rejected', tone: 'error' }
  // : es === 'none' ? { title: 'Face profile', sub: 'Not registered yet', label: 'Required', tone: 'warning' }
  // : { title: 'Selfie check-in', sub: faceRegistered ? 'Setup completed on this device' : 'Not set up yet', label: faceRegistered ? 'Ready' : 'Required', tone: faceRegistered ? 'success' : 'warning' };
  return (
    <Screen
      edges={['top']}
      header={<Header large title="My Profile" right={<HeaderIconButton name="settings-outline" label="Settings" onPress={() => router.push('/settings')} />} />}
    >
      <View style={styles.head}>
        <Pressable onPress={changePhoto} accessibilityRole="button" accessibilityLabel="Change profile photo" style={styles.photoWrap}>
          <Avatar name={user.name} size={96} uri={photoUri} />
          <View style={styles.camBadge}><Icon name="camera-outline" size={16} color={colors.onPrimary} /></View>
        </Pressable>
        {photoMsg ? <AppText variant="caption" color={colors.error} align="center" style={{ marginTop: spacing.sm }}>{photoMsg}</AppText> : null}
        <AppText variant="h2" style={{ marginTop: spacing.md }}>{user.name}</AppText>
        <AppText variant="small">{user.id} · {user.role}</AppText>
      </View>

      {profileStatus.error ? (
        <Pressable onPress={loadProfile} accessibilityRole="button" style={styles.retry}>
          <AppText variant="caption" color={colors.error}>Could not load all details. Tap to try again.</AppText>
        </Pressable>
      ) : null}
      <Card padded={false}>
        <DetailRow icon="mail-outline" label="Email" value={user.email} />
        <DetailRow icon="call-outline" label="Phone" value={user.phone} />
        <DetailRow icon="gift-outline" label="Date of Birth" value={user.dob ? formatShortDate(parseISODate(user.dob)) : '—'} />
        <DetailRow icon="briefcase-outline" label="Department" value={user.department} />
        <DetailRow icon="calendar-outline" label="Joining Date" value={user.joinedOn ? formatShortDate(parseISODate(user.joinedOn)) : '—'} last />
      </Card>

      {/* Security section (selfie check-in / face profile) hidden for now
      <SectionHeader title="Security" />
      <Card padded={false}>
        <ListRow
          icon="scan-outline"
          title={face.title}
          subtitle={face.sub}
          right={<StatusBadge label={face.label} tone={face.tone} />}
          onPress={() => router.push('/face-register')}
          last
        />
      </Card>
      */}

      <SectionHeader title="More" />
      <Card padded={false}>
        <ListRow icon="wallet-outline" title="Salary slips" onPress={() => router.push('/salary')} />
        <ListRow icon="create-outline" title="Attendance request" onPress={() => router.push('/attendance-request')} />
        <ListRow icon="time-outline" title="Shift details" onPress={() => router.push('/shift')} />
        <ListRow icon="notifications-outline" title="Notifications" onPress={() => router.push('/notifications')} />
        <ListRow icon="settings-outline" title="Settings" onPress={() => router.push('/settings')} last />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', paddingVertical: spacing.lg },
  detail: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  photoWrap: { width: 96, height: 96 },
  camBadge: { position: 'absolute', right: 0, bottom: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  retry: { alignItems: 'center', paddingBottom: spacing.sm },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
});
