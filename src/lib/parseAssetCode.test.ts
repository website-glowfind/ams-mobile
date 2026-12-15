import { parseAssetCode } from './parseAssetCode';

describe('parseAssetCode', () => {
  it.each([
    ['http://192.168.1.10:3001/asset/KH-LAP-001', 'KH-LAP-001'],
    ['https://hris-app.onrender.com/asset/CV-MON-0012/', 'CV-MON-0012'],
    ['https://x.com/asset/KH-LAP-001?ref=print#top', 'KH-LAP-001'],
    ['https://x.com/asset/KH%20LAP-001', 'KH LAP-001'],
    ['  KH-LAP-001  ', 'KH-LAP-001'],
    ['https://google.com/search?q=1', null],
    ['hello world', null],
    ['', null],
  ])('%j → %j', (input, expected) => {
    expect(parseAssetCode(input)).toBe(expected);
  });
});
