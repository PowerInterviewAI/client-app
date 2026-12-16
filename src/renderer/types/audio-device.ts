export interface AudioDevice {
  name: string;
  index: number;
  /** The device the OS uses by default, which is the one a call app opens unless told otherwise. */
  isSystemDefault: boolean;
  /**
   * Whether `name` is the device's own label. Without microphone permission the labels are empty
   * and `name` is made up ("Input Device 1"), which matches nothing once the labels appear.
   */
  labelled: boolean;
}
