export interface AudioDevice {
  name: string;
  index: number;
  /** The device the OS uses by default, which is the one a call app opens unless told otherwise. */
  isSystemDefault: boolean;
}
