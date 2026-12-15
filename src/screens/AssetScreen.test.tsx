import { act, render, screen } from '@testing-library/react-native';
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
    await render(<AssetScreen code="KH-DT-001" onScanAgain={jest.fn()} />);
    expect(screen.queryByText('Ginigising ang server…')).toBeNull();
    await act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(screen.getByText('Ginigising ang server…')).toBeOnTheScreen();
  });

  it('says when no asset has the code', async () => {
    mockedFetch.mockResolvedValue({ kind: 'not-found' });
    await render(<AssetScreen code="NOPE-000" onScanAgain={jest.fn()} />);
    expect(await screen.findByText('Walang asset na may code na NOPE-000.')).toBeOnTheScreen();
  });

  it('says when the asset is not an IT asset', async () => {
    mockedFetch.mockResolvedValue({ kind: 'not-it', asset: { deviceCode: 'CV-AP-014', assetType: 'General' } });
    await render(<AssetScreen code="CV-AP-014" onScanAgain={jest.fn()} />);
    expect(await screen.findByText('Hindi IT asset ito.')).toBeOnTheScreen();
  });

  it('says when the API URL is not set', async () => {
    mockedFetch.mockResolvedValue({ kind: 'config' });
    await render(<AssetScreen code="KH-DT-001" onScanAgain={jest.fn()} />);
    expect(await screen.findByText('Walang naka-set na API URL.')).toBeOnTheScreen();
  });

  it('offers Try Again on an error', async () => {
    mockedFetch.mockResolvedValue({ kind: 'error' });
    await render(<AssetScreen code="KH-DT-001" onScanAgain={jest.fn()} />);
    expect(await screen.findByText('Walang internet o may problema sa server.')).toBeOnTheScreen();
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
    await render(<AssetScreen code="KH-DT-001" onScanAgain={jest.fn()} />);
    expect(await screen.findByText('Khealth Corporation')).toBeOnTheScreen();
    expect(screen.getByText('Freo, Denvher M.')).toBeOnTheScreen();
    expect(screen.getByText('GMKTec / NucBox K10')).toBeOnTheScreen();
    expect(screen.getByText('Jul 29, 2026')).toBeOnTheScreen();
    expect(screen.queryByText('Serial Number')).toBeNull();
    expect(screen.getByText('Scan Again')).toBeOnTheScreen();
  });
});
