// Billing abstraction. Swap these two functions for Google Play Billing later.
// They never report a purchase that did not happen.
export const billing = {
  purchase: async (): Promise<boolean> => false,
  restore: async (): Promise<boolean> => false,
};
