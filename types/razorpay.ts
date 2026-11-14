export interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export type PaymentRequest = { booking_id: number; action: 'checkout' } |
  ({ booking_id: number; action: 'verify' } & RazorpayResponse);

export type PaymentResult = { state: 'paid' | 'pending' } | {
  state: 'checkout';
  key: string;
  order_id: string;
  amount: number;
  currency: 'INR';
};

export interface RazorpayOptions {
  key: string;
  amount: number;
  currency: 'INR';
  order_id: string;
  name: string;
  description: string;
  theme: { color: string };
  prefill?: { name?: string };
  modal: { ondismiss: () => void };
  handler: (response: RazorpayResponse) => Promise<void>;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => {
      open(): void;
      on(event: 'payment.failed', callback: (response: { error?: { description?: string } }) => void): void;
    };
  }
}
