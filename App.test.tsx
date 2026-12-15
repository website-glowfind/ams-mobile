import { fireEvent, render, screen } from '@testing-library/react-native';
import App from './App';

jest.mock('expo-camera', () => ({
  CameraView: () => null,
  useCameraPermissions: () => [{ granted: true, canAskAgain: true }, jest.fn()],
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
    expect(screen.getByText('Itapat ang camera sa QR ng IT asset.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('‹ Bumalik'));
    expect(screen.getByText('Scan QR')).toBeOnTheScreen();
  });
});
