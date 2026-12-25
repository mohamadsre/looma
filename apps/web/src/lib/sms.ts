/**
 * SMS provider interface (OTP-ready).
 * No provider is contracted yet: the default implementation returns
 * `disabled` and NEVER pretends a message was sent. Wire a real provider
 * (Kavenegar / Melipayamak …) here behind SMS_PROVIDER env when available.
 */
export type SmsSendResult = { status: 'disabled' | 'sent' };

export interface SmsProvider {
  sendOtp(phone: string): Promise<SmsSendResult>;
}

const disabledProvider: SmsProvider = {
  async sendOtp() {
    return { status: 'disabled' };
  },
};

export function getSmsProvider(): SmsProvider {
  // SMS_PROVIDER env selects a real adapter in a later phase.
  return disabledProvider;
}

export async function sendOtp(phone: string): Promise<SmsSendResult> {
  return getSmsProvider().sendOtp(phone);
}
