import { act, render, screen } from '@testing-library/react-native';
import { ScannerScreen } from './ScannerScreen';

let onScanned: ((r: { data: string }) => void) | undefined;

jest.mock('expo-camera', () => ({
  CameraView: (props: { onBarcodeScanned?: (r: { data: string }) => void }) => {
    onScanned = props.onBarcodeScanned;
    return null;
  },
  useCameraPermissions: () => [{ granted: true, canAskAgain: true }, jest.fn()],
}));

async function scan(data: string) {
  await act(() => onScanned?.({ data }));
}

describe('ScannerScreen', () => {
  beforeEach(() => {
    onScanned = undefined;
  });

  it('calls onCode once for repeated scans', async () => {
    const onCode = jest.fn();
    await render(<ScannerScreen onCode={onCode} onBack={jest.fn()} />);
    await scan('https://x/asset/KH-LAP-001');
    await scan('https://x/asset/KH-LAP-001');
    await scan('https://x/asset/KH-LAP-001');
    expect(onCode).toHaveBeenCalledTimes(1);
    expect(onCode).toHaveBeenCalledWith('KH-LAP-001');
  });

  it('rejects a QR that is not an asset QR', async () => {
    const onCode = jest.fn();
    await render(<ScannerScreen onCode={onCode} onBack={jest.fn()} />);
    await scan('hello world');
    expect(screen.getByText('Hindi asset QR ito.')).toBeOnTheScreen();
    expect(onCode).not.toHaveBeenCalled();
  });
});
