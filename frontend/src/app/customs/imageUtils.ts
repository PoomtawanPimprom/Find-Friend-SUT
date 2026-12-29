interface ImageLimits {
  maxWidth?: number;
  maxHeight?: number;
}

export const UNREADABLE_IMAGE = 'เปิดไฟล์นี้ไม่ได้ จึงยังไม่ได้ใส่รูปนี้ ลองเลือกไฟล์ jpg, jpeg, png หรือ gif';

/** Makes the chosen picture smaller and turns it into text. `failed` is called for a file that is not a picture. */
export function handleFileChange(
  event: any,
  done: (base64: string) => void,
  failed: () => void = () => {},
  { maxWidth = 800, maxHeight = 600 }: ImageLimits = {}
): void {
  const file = event.target.files[0];
  if (!file) return;

  const url = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    URL.revokeObjectURL(url);
    const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d')!;
    // JPEG has no transparency: without this it turns black
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    done(canvas.toDataURL('image/jpeg', 0.7));
  };
  image.onerror = () => {
    URL.revokeObjectURL(url);
    failed();
  };
  image.src = url;
}
