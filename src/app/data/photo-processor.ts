import { Injectable } from '@angular/core';

const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.85;

export const fitWithin = (width: number, height: number, maxSide: number) => {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
};

@Injectable({ providedIn: 'root' })
export class PhotoProcessor {
  async toJpeg(file: Blob): Promise<Blob> {
    const bitmap = await createImageBitmap(file).catch(() => {
      throw new Error('El formato de la imagen no es compatible. Probar con una foto JPEG o PNG.');
    });
    try {
      return await this.render(bitmap, bitmap.width, bitmap.height);
    } finally {
      bitmap.close();
    }
  }

  captureFrame(video: HTMLVideoElement): Promise<Blob> {
    return this.render(video, video.videoWidth, video.videoHeight);
  }

  private render(
    source: CanvasImageSource,
    sourceWidth: number,
    sourceHeight: number,
  ): Promise<Blob> {
    const canvas = document.createElement('canvas');
    const { width, height } = fitWithin(sourceWidth, sourceHeight, MAX_SIDE);
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')!.drawImage(source, 0, 0, width, height);
    return new Promise((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('No se pudo procesar la foto.'))),
        'image/jpeg',
        JPEG_QUALITY,
      ),
    );
  }
}
