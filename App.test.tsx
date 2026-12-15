import { BackHandler } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import App from './App';

jest.mock('expo-camera', () => ({
  CameraView: () => null,
  useCameraPermissions: () => [{ granted: true, canAskAgain: true }, jest.fn(), jest.fn()],
}));
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children?: React.ReactNode }) => children,
}));

describe('App', () => {
  it('opens on Home with the brand and a Scan QR button', async () => {
    await render(<App />);
    expect(screen.getByText('KHealth | Careview')).toBeOnTheScreen();
    expect(screen.getByText('Scan QR')).toBeOnTheScreen();
  });

  it('goes to the scanner when Scan QR is pressed, and back to Home', async () => {
    await render(<App />);
    await fireEvent.press(screen.getByText('Scan QR'));
    expect(screen.getByText('Point the camera at the QR code on an IT asset.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('‹ Back'));
    expect(screen.getByText('Scan QR')).toBeOnTheScreen();
  });

  it('sends the Android back button to Home instead of closing the app', async () => {
    let onBack: ((event: never) => boolean | null | undefined) | undefined;
    const spy = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      onBack = handler;
      return { remove: jest.fn() };
    });
    try {
      await render(<App />);
      await fireEvent.press(screen.getByText('Scan QR'));
      let handled: boolean | null | undefined;
      await act(() => {
        handled = onBack?.(undefined as never);
      });
      expect(handled).toBe(true);
      expect(screen.getByText('Scan QR')).toBeOnTheScreen();
      // On Home the app lets Android handle back (close the app).
      expect(onBack?.(undefined as never)).toBe(false);
    } finally {
      spy.mockRestore();
    }
  });
});
