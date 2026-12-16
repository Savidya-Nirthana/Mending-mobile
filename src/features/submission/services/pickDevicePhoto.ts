import type { PhotoFile } from './imageCompressor';

/** Native stub: native builds capture tally sheets with the in-app camera. */
export function pickDevicePhoto(): Promise<PhotoFile | null> {
  return Promise.resolve(null);
}
