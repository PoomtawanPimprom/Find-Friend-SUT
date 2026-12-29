import { handleFileChange } from './imageUtils';

describe('handleFileChange', () => {
  const choose = (file: Blob, limits = {}) => new Promise<string>((resolve, reject) =>
    handleFileChange({ target: { files: [file] } }, resolve, () => reject('not a picture'), limits));

  it('makes a picture fit, and gives transparent parts a white background', async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 300;
    const png = await new Promise<Blob>(resolve => canvas.toBlob(blob => resolve(blob!)));
    const image = new Image();
    image.src = await choose(png, { maxWidth: 300, maxHeight: 300 });
    await image.decode();
    expect([image.width, image.height]).toEqual([300, 100]);
    canvas.getContext('2d')!.drawImage(image, 0, 0);
    expect(Array.from(canvas.getContext('2d')!.getImageData(5, 5, 1, 1).data)).toEqual([255, 255, 255, 255]);
  });

  it('reports a file that is not a picture', async () => {
    await expectAsync(choose(new Blob(['text'], { type: 'image/png' }))).toBeRejectedWith('not a picture');
  });
});
