import { forwardRef, useImperativeHandle, useRef } from 'react';
import { Linking, Platform, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ErrorState, LoadingState } from './StateViews';

// The API accepts a live-camera photo under ~1.5 MB as a base64 data URL.
const MAX_DATA_URL_LENGTH = 1400000;
// A real camera frame is far larger than this; anything smaller is an empty/black capture.
const MIN_DATA_URL_LENGTH = 2000;

// Live front camera. No gallery/file picking anywhere: the only image source is CameraView.
//   ref.capture()                 -> data URL (JPEG) small enough for the API
//   ref.capture({ practice: true }) -> takes a throw-away frame (nothing is kept) and returns null
const FrontCamera = forwardRef(function FrontCamera({ onReady, onError }, ref) {
  const cam = useRef(null);

  useImperativeHandle(ref, () => ({
    async capture({ practice = false } = {}) {
      if (!cam.current) throw new Error('The camera is not ready yet.');
      if (practice) {
        await cam.current.takePictureAsync({ quality: 0.1, skipProcessing: true });
        return null;
      }
      for (const quality of [0.5, 0.3, 0.15]) {
        const pic = await cam.current.takePictureAsync({ quality, base64: true, exif: false, imageType: 'jpg' });
        let data = pic.base64 || (pic.uri && pic.uri.startsWith('data:') ? pic.uri : null);
        if (!data) throw new Error('Could not read the photo from the camera.');
        if (!data.startsWith('data:')) data = `data:image/jpeg;base64,${data}`;
        if (data.length < MIN_DATA_URL_LENGTH) throw new Error('The camera returned an empty photo. Please try again.');
        if (data.length <= MAX_DATA_URL_LENGTH) return data;
      }
      throw new Error('The photo is too large to send. Please try again.');
    },
  }));

  return <CameraView ref={cam} style={StyleSheet.absoluteFill} facing="front" onCameraReady={onReady} onMountError={(e) => onError && onError((e && e.message) || 'Could not start the camera.')} />;
});

export default FrontCamera;

// Renders `children` only once camera permission is granted; otherwise a clear state with an action.
export function CameraGate({ children }) {
  const [permission, requestPermission] = useCameraPermissions();
  if (!permission) return <LoadingState label="Checking camera access…" />;
  if (!permission.granted) {
    const canAsk = permission.canAskAgain;
    return (
      <ErrorState
        icon="camera-outline"
        title="Camera access needed"
        message="Mireva Staff needs the front camera to take your live attendance selfie."
        actionLabel={canAsk || Platform.OS === 'web' ? 'Allow camera' : 'Open settings'}
        onAction={canAsk || Platform.OS === 'web' ? requestPermission : () => Linking.openSettings()}
      />
    );
  }
  return children;
}
