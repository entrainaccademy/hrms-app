import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Button, CameraFrame, CameraGate, Card, EmptyState, FrontCamera, Header, Icon, IconCircle, ProgressBar, Screen } from '../components';
import { colors, spacing } from '../theme';
import { useApp } from '../context/AppContext';
import { submitEnrollment } from '../api/face';

const POSES = [
  { key: 'front', label: 'Look straight at the camera' },
  { key: 'left', label: 'Slowly turn your head to the left' },
  { key: 'right', label: 'Slowly turn your head to the right' },
];
const TIPS = [
  { icon: 'sunny-outline', text: 'Stand in a well-lit area, facing the light' },
  { icon: 'glasses-outline', text: 'Remove sunglasses, masks or caps' },
  { icon: 'scan-outline', text: 'Keep your face inside the oval guide' },
];

// 5. Face registration. When the server supports face verification the employee captures one live photo that HR approves
// in person (pending -> approved / rejected). Otherwise it is the local practice guide (nothing is stored or matched).
export default function FaceRegister() {
  const { mode } = useLocalSearchParams();
  const { setFaceRegistered, enrollment, setEnrollment, refreshEnrollment } = useApp();
  const st = enrollment.state;
  const supported = st === 'none' || st === 'pending' || st === 'approved' || st === 'rejected';
  const [phase, setPhase] = useState('intro'); // intro | capture | submitting | done
  const [checking, setChecking] = useState(false);
  // What the screen shows: the server status wins over the intro while a request is pending/approved.
  const view = supported && phase === 'intro' && (st === 'pending' || st === 'approved') ? st : phase;
  const [pose, setPose] = useState(0);
  const [flash, setFlash] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const cam = useRef(null);

  const capture = async () => {
    if (busy || !ready) return;
    setBusy(true);
    setError(null);
    try {
      if (supported) {
        const dataUrl = await cam.current.capture();
        setFlash(true);
        setTimeout(() => setFlash(false), 140);
        setPhase('submitting');
        try {
          await submitEnrollment(dataUrl);
          setEnrollment({ state: 'pending', note: null, submittedAt: new Date().toISOString(), reviewedAt: null });
          setPhase('done');
          refreshEnrollment();
        } catch (e) {
          if (e.status === 409) refreshEnrollment(); // already pending/approved: show the real status
          setError(e.message || 'Could not send your photo. Please try again.');
          setReady(false);
          setPhase(e.status === 409 ? 'intro' : 'capture');
        }
        return;
      }
      await cam.current.capture({ practice: true });
      setFlash(true);
      setTimeout(() => setFlash(false), 140);
      if (pose >= POSES.length - 1) { setFaceRegistered(true); setPhase('done'); }
      else setPose((p) => p + 1);
    } catch (e) {
      setError(e.message || 'Could not take the photo. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const finish = () => {
    if (supported) return st === 'approved' && mode ? router.replace(`/selfie?mode=${mode}`) : mode ? router.dismissTo('/(tabs)') : router.back();
    return mode ? router.replace(`/selfie?mode=${mode}`) : router.back();
  };
  const checkStatus = async () => { setChecking(true); await refreshEnrollment(); setChecking(false); };

  return (
    <Screen
      header={<Header title="Face registration" subtitle={phase === 'capture' ? (supported ? 'Take your photo' : `Photo ${pose + 1} of ${POSES.length}`) : supported && view !== 'intro' && view !== 'done' ? 'Face profile' : 'One-time setup'} />}
      footer={
        view === 'intro' ? <Button title={st === 'rejected' ? 'Take a new photo' : 'Start'} icon="camera-outline" onPress={() => { setError(null); setPhase('capture'); }} />
          : view === 'pending' ? (<>
            <Button title="Check status" icon="refresh-outline" loading={checking} onPress={checkStatus} />
            <Button title={mode ? 'Back to home' : 'Done'} variant="ghost" onPress={finish} />
          </>)
            : view === 'approved' ? <Button title={mode ? 'Continue to selfie' : 'Done'} onPress={finish} />
              : view === 'done' ? <Button title={supported ? 'Done' : mode ? 'Continue to selfie' : 'Done'} onPress={finish} />
                : null
      }
    >
      {view === 'intro' ? (
        <View>
          <IconCircle name="scan-outline" size={72} style={{ marginTop: spacing.lg }} />
          <AppText variant="h1" style={{ marginTop: spacing.xl }}>{supported ? 'Register your face' : 'Set up your selfie'}</AppText>
          <AppText variant="small" style={{ marginTop: spacing.sm }}>
            {supported
              ? 'Take one clear photo facing the camera in good light. HR will verify you in person and approve it before you can check in.'
              : 'Take three quick practice photos to get comfortable framing your face. They stay on this device and are not saved.'}
          </AppText>
          {st === 'rejected' ? (
            <AppText variant="small" color={colors.error} style={{ marginTop: spacing.md }}>
              HR could not approve your previous photo{enrollment.note ? `: ${enrollment.note}` : '.'} Please take a new one.
            </AppText>
          ) : null}
          {error ? <AppText variant="caption" color={colors.error} style={{ marginTop: spacing.md }}>{error}</AppText> : null}
          <Card padded={false} style={{ marginTop: spacing.xl }}>
            {TIPS.map((t, i) => (
              <View key={t.text} style={[styles.tip, i < TIPS.length - 1 && styles.tipDivider]}>
                <Icon name={t.icon} size={22} color={colors.secondary} />
                <AppText variant="small" color={colors.text} style={{ flex: 1 }}>{t.text}</AppText>
              </View>
            ))}
          </Card>
          <View style={styles.privacy}>
            <Icon name="shield-checkmark-outline" size={20} color={colors.success} />
            <AppText variant="caption" style={{ flex: 1 }}>{supported ? 'Your photo is used only to verify your attendance selfies and is visible to HR administrators only.' : 'Your live selfie is sent to HR with each check-in and check-out as attendance proof.'}</AppText>
          </View>
        </View>
      ) : null}

      {view === 'capture' ? (
        <CameraGate>
          <View style={{ gap: spacing.lg }}>
            <CameraFrame hint={supported ? POSES[0].label : POSES[pose].label} cameraSlot={<FrontCamera ref={cam} onReady={() => setReady(true)} onError={(m) => setError(`Couldn't start the camera. ${m}`)} />}>
              {flash ? <View style={styles.flash} pointerEvents="none" /> : null}
            </CameraFrame>
            {supported ? null : <ProgressBar value={(pose / POSES.length) * 100} color={colors.secondary} />}
            {error ? <AppText variant="caption" color={colors.error} align="center">{error}</AppText> : null}
            <View style={{ alignItems: 'center' }}>
              <Pressable onPress={capture} disabled={!ready || busy} accessibilityRole="button" accessibilityLabel={supported ? 'Take photo' : `Capture photo ${pose + 1}`} accessibilityState={{ disabled: !ready || busy }} style={[styles.shutterOuter, (!ready || busy) && { opacity: 0.4 }]}>
                <View style={styles.shutterInner} />
              </Pressable>
            </View>
          </View>
        </CameraGate>
      ) : null}

      {view === 'submitting' ? (
        <EmptyState icon="cloud-upload-outline" title="Sending your photo" message="Please wait a moment." style={{ marginTop: spacing.xxxl }} />
      ) : null}

      {view === 'done' ? (
        supported
          ? <EmptyState icon="time-outline" tone="warning" title="Awaiting HR approval" message="Your photo was sent. HR will verify you in person and approve it. You can check in once it is approved." style={{ marginTop: spacing.xxxl }} />
          : <EmptyState icon="checkmark-circle-outline" tone="success" title="You're all set" message="Your selfie is captured live at every check-in and check-out." style={{ marginTop: spacing.xxxl }} />
      ) : null}

      {view === 'pending' ? (
        <EmptyState icon="time-outline" tone="warning" title="Awaiting HR approval" message="Your photo is with HR. They will verify you in person and approve it, then you can check in." style={{ marginTop: spacing.xxxl }} />
      ) : null}

      {view === 'approved' ? (
        <EmptyState icon="checkmark-circle-outline" tone="success" title="Face approved" message="HR has approved your face profile. Your live selfie is checked at every check-in and check-out." style={{ marginTop: spacing.xxxl }} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tip: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  tipDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg },
  flash: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.7)' },
  shutterOuter: { width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.primary },
});
