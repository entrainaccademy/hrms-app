import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Button, Card, EmptyState, ErrorState, Header, InfoRow, Screen, StepList } from '../components';
import { spacing } from '../theme';
import { useApp } from '../context/AppContext';
import { punch } from '../api/attendance';
import { formatDistance } from '../utils/geo';
import { setPendingPunchToast } from '../utils/punchToast';

// 7. Submission status. The selfie and GPS position are sent to the server, which checks the
// work-zone radius and records attendance. No face matching happens anywhere in the app.
export default function Verification() {
  const { mode = 'in' } = useLocalSearchParams();
  const { punchDraft, setPunchDraft, applyPunch, refreshAttendance, refreshEnrollment } = useApp();
  const [phase, setPhase] = useState('sending'); // sending | done | failed
  const [failure, setFailure] = useState(null); // { title, message, kind }
  const [saved, setSaved] = useState(null); // parsed record
  const [attempt, setAttempt] = useState(0);
  const inFlight = useRef(false);
  const draft = useRef(punchDraft);
  useEffect(() => { if (punchDraft) draft.current = punchDraft; }, [punchDraft]); // keep it after the draft is cleared

  const send = useCallback(async () => {
    const d = draft.current;
    if (!d || !d.selfie) { router.replace('/(tabs)'); return; }
    if (inFlight.current) return;
    inFlight.current = true;
    setPhase('sending');
    try {
      const record = await punch(mode, { latitude: d.latitude, longitude: d.longitude, selfie: d.selfie });
      setSaved(applyPunch(record));
      setPhase('done');
    } catch (e) {
      if (e.status === 401) return; // session ended; the auth guard takes over
      let f = { title: "Couldn't record attendance", message: e.message, kind: 'other' };
      if (e.status === 403 && !/outside|radius|too far|away/i.test(e.message || '') && /face|enrol|live|match|verif|biometric/i.test(e.message || '')) {
        f = { title: 'Face not verified', message: e.message, kind: 'face' };
        refreshEnrollment();
      } else if (e.status === 503) f = { title: 'Verification unavailable', message: `${e.message || 'The face verification service is not available right now.'} Nothing was recorded. Please try again later.`, kind: 'config' };
      else if (e.status === 403) f = { title: "You're outside the work zone", message: e.message || 'Move closer to your workplace and try again.', kind: 'zone' };
      else if (e.status === 409) { f = { title: mode === 'out' ? 'Check-out not possible' : 'Already checked in', message: e.message, kind: 'conflict' }; refreshAttendance(); }
      else if (e.status === 400) f = { title: 'Attendance unavailable', message: e.message || 'No workplace has been configured yet. Please contact HR.', kind: 'config' };
      else if (e.code === 'timeout' || e.code === 'network') f = { title: "Couldn't confirm your attendance", message: `${e.message} Open Home to see whether it was recorded before trying again.`, kind: 'network' };
      setFailure(f);
      setPhase('failed');
    } finally {
      inFlight.current = false;
    }
  }, [mode, applyPunch, refreshAttendance, refreshEnrollment]);

  useEffect(() => { send(); }, [attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = () => {
    setPunchDraft(null);
    setPendingPunchToast(mode);
    router.dismissTo('/(tabs)');
  };
  const goHome = () => { setPunchDraft(null); router.dismissTo('/(tabs)'); };

  const steps = [
    { label: 'Selfie captured', state: 'done' },
    { label: 'Sending to the HR system', state: 'active' },
    { label: mode === 'out' ? 'Recording check-out' : 'Recording check-in', state: 'pending' },
  ];

  return (
    <Screen
      header={<Header title="Submit attendance" subtitle="Step 3 of 3 · Submit" showBack={phase === 'failed'} />}
      footer={
        phase === 'done' ? <Button title="Continue" icon="checkmark-outline" onPress={finish} />
          : phase === 'failed' ? (
            failure.kind === 'conflict' || failure.kind === 'config'
              ? <Button title="Back to home" onPress={goHome} />
              : (<>
                {failure.kind === 'zone'
                  ? <Button title="Check location again" icon="location-outline" onPress={() => router.replace(`/location-check?mode=${mode}`)} />
                  : failure.kind === 'face' ? null
                    : <Button title="Try again" icon="refresh-outline" onPress={() => setAttempt((a) => a + 1)} />}
                <Button title="Retake selfie" variant={failure.kind === 'face' ? 'primary' : 'secondary'} onPress={() => router.replace(`/selfie?mode=${mode}`)} />
                <Button title="Cancel" variant="ghost" onPress={goHome} />
              </>)
          ) : null
      }
    >
      {phase === 'sending' ? (
        <View style={{ marginTop: spacing.huge }}>
          <AppText variant="h2" align="center" accessibilityLiveRegion="polite">Submitting your attendance</AppText>
          <AppText variant="small" align="center" style={{ marginTop: spacing.xs, marginBottom: spacing.xxl }}>Hold on, this will only take a few seconds.</AppText>
          <View style={{ alignSelf: 'center' }}><StepList steps={steps} /></View>
        </View>
      ) : null}

      {phase === 'done' && saved ? (
        <View>
          <EmptyState icon="checkmark-circle-outline" tone="success" title={mode === 'out' ? 'Check-out recorded' : 'Check-in recorded'} message="Your attendance was saved and your selfie was sent to HR." style={{ marginTop: spacing.xl }} />
          <Card padded={false}>
            <InfoRow label="Workplace" value={saved.workplaceName || '—'} />
            {saved.distanceMeters != null ? <InfoRow label="Distance" value={formatDistance(saved.distanceMeters)} /> : null}
            <InfoRow label="Selfie" value="Received" last />
          </Card>
        </View>
      ) : null}

      {phase === 'failed' ? (
        <ErrorState icon="close-circle-outline" title={failure.title} message={failure.message} actionLabel={null} style={{ marginTop: spacing.xl }} />
      ) : null}
    </Screen>
  );
}
