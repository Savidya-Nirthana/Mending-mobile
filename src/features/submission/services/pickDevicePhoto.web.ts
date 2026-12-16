import type { PhotoFile } from './imageCompressor';

/**
 * Web photo picker for testing and devices without camera access.
 * Opens the browser file chooser and returns a data URL + natural dimensions.
 */
export function pickDevicePhoto(): Promise<PhotoFile | null> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(null);
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.display = 'none';

    let settled = false;
    const finish = (result: PhotoFile | null): void => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(result);
    };

    input.addEventListener('cancel', () => finish(null));
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) {
        finish(null);
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => finish(null);
      reader.onload = () => {
        const uri = typeof reader.result === 'string' ? reader.result : null;
        if (!uri) {
          finish(null);
          return;
        }
        const img = new window.Image();
        img.onerror = () => finish({ uri, width: 1280, height: 960 });
        img.onload = () =>
          finish({
            uri,
            width: img.naturalWidth || 1280,
            height: img.naturalHeight || 960,
          });
        img.src = uri;
      };
      reader.readAsDataURL(file);
    });

    document.body.appendChild(input);
    input.click();
  });
}
