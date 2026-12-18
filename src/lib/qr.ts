import QRCode from 'qrcode';

export async function qrDataUrl(text: string, size = 320): Promise<string> {
  return QRCode.toDataURL(text, {
    margin: 1,
    width: size,
    errorCorrectionLevel: 'M',
    color: { dark: '#0a0b10ff', light: '#ffffffff' },
  });
}
