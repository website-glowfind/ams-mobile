import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AssetScreen } from './AssetScreen';
import { fetchAssetByCode, type FetchResult } from '../lib/api';

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children?: React.ReactNode }) => children,
}));
jest.mock('../lib/api', () => ({ fetchAssetByCode: jest.fn() }));
const mockedFetch = fetchAssetByCode as jest.MockedFunction<typeof fetchAssetByCode>;

describe('AssetScreen', () => {
  afterEach(() => {
    jest.useRealTimers();
    mockedFetch.mockReset();
  });

  it('shows the waking message when the server is slow', async () => {
    jest.useFakeTimers();
    mockedFetch.mockReturnValue(new Promise<FetchResult>(() => {}));
    await render(<AssetScreen code="KH-DT-001" onScanAgain={jest.fn()} onClose={jest.fn()} />);
    expect(screen.queryByText('Waking up the server…')).toBeNull();
    await act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(screen.getByText('Waking up the server…')).toBeOnTheScreen();
  });

  it('lets the user cancel while waiting', async () => {
    mockedFetch.mockReturnValue(new Promise<FetchResult>(() => {}));
    const onClose = jest.fn();
    await render(<AssetScreen code="KH-DT-001" onScanAgain={jest.fn()} onClose={onClose} />);
    await fireEvent.press(screen.getByText('Cancel'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('stops the request when the screen closes', async () => {
    mockedFetch.mockReturnValue(new Promise<FetchResult>(() => {}));
    await render(<AssetScreen code="KH-DT-001" onScanAgain={jest.fn()} onClose={jest.fn()} />);
    const signal = mockedFetch.mock.calls[0][1]?.signal;
    expect(signal?.aborted).toBe(false);
    await screen.unmount();
    expect(signal?.aborted).toBe(true);
  });

  it('says when no asset has the code', async () => {
    mockedFetch.mockResolvedValue({ kind: 'not-found' });
    await render(<AssetScreen code="NOPE-000" onScanAgain={jest.fn()} onClose={jest.fn()} />);
    expect(await screen.findByText('No asset found with code NOPE-000.')).toBeOnTheScreen();
  });

  it('says when the asset is not an IT asset', async () => {
    mockedFetch.mockResolvedValue({ kind: 'not-it', asset: { deviceCode: 'CV-AP-014', assetType: 'General' } });
    await render(<AssetScreen code="CV-AP-014" onScanAgain={jest.fn()} onClose={jest.fn()} />);
    expect(await screen.findByText('This is not an IT asset.')).toBeOnTheScreen();
  });

  it('says when the API URL is not set', async () => {
    mockedFetch.mockResolvedValue({ kind: 'config' });
    await render(<AssetScreen code="KH-DT-001" onScanAgain={jest.fn()} onClose={jest.fn()} />);
    expect(await screen.findByText('The API URL is not set.')).toBeOnTheScreen();
  });

  it('offers Try Again on an error', async () => {
    mockedFetch.mockResolvedValue({ kind: 'error' });
    await render(<AssetScreen code="KH-DT-001" onScanAgain={jest.fn()} onClose={jest.fn()} />);
    expect(await screen.findByText('No internet connection, or the server is unavailable.')).toBeOnTheScreen();
    expect(screen.getByText('Try Again')).toBeOnTheScreen();
  });

  it('shows the asset like the web scan page, hiding empty rows', async () => {
    mockedFetch.mockResolvedValue({
      kind: 'ok',
      asset: {
        deviceCode: 'KH-DT-001', name: 'Mini Computer', company: 'KHEALTH', assetType: 'IT',
        assignedTo: 'Freo, Denvher M.', brand: 'GMKTec', model: 'NucBox K10',
        purchaseDate: '2026-07-29T00:00:00.000Z',
      },
    });
    await render(<AssetScreen code="KH-DT-001" onScanAgain={jest.fn()} onClose={jest.fn()} />);
    expect(await screen.findByText('Khealth Corporation')).toBeOnTheScreen();
    expect(screen.getByText('Freo, Denvher M.')).toBeOnTheScreen();
    expect(screen.getByText('GMKTec / NucBox K10')).toBeOnTheScreen();
    expect(screen.getByText('Jul 29, 2026')).toBeOnTheScreen();
    expect(screen.queryByText('Serial Number')).toBeNull();
    expect(screen.getByText('Scan Again')).toBeOnTheScreen();
  });
});
