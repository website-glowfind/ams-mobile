import { AppState } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import { ScannerScreen } from './ScannerScreen';

let onScanned: ((r: { data: string }) => void) | undefined;
let mockPermission = { granted: true, canAskAgain: true };
const mockGetPermission = jest.fn();

jest.mock('expo-camera', () => ({
  CameraView: (props: { onBarcodeScanned?: (r: { data: string }) => void }) => {
    onScanned = props.onBarcodeScanned;
    return null;
  },
  useCameraPermissions: () => [mockPermission, jest.fn(), mockGetPermission],
}));

async function scan(data: string) {
  await act(() => onScanned?.({ data }));
}

describe('ScannerScreen', () => {
  beforeEach(() => {
    onScanned = undefined;
    mockPermission = { granted: true, canAskAgain: true };
    mockGetPermission.mockReset();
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

  it('re-checks the camera permission when returning from Settings', async () => {
    mockPermission = { granted: false, canAskAgain: false };
    let onAppState: ((state: string) => void) | undefined;
    const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      onAppState = handler as (state: string) => void;
      return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
    });
    await render(<ScannerScreen onCode={jest.fn()} onBack={jest.fn()} />);
    expect(screen.getByText('Buksan ang Settings')).toBeOnTheScreen();
    await act(() => onAppState?.('active'));
    expect(mockGetPermission).toHaveBeenCalled();
    spy.mockRestore();
  });
});
