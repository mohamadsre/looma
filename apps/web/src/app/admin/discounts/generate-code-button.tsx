'use client';

/** Fills the discount code input with a random unambiguous code. */
export function GenerateCodeButton() {
  return (
    <button
      type="button"
      className="text-sm font-bold text-cypress underline underline-offset-4"
      onClick={() => {
        const el = document.getElementById('discount-code') as HTMLInputElement | null;
        if (!el) return;
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = 'LOOMA-';
        for (let i = 0; i < 6; i += 1) {
          code += chars[Math.floor(Math.random() * chars.length)];
        }
        el.value = code;
        el.focus();
      }}
    >
      تولید کد تصادفی
    </button>
  );
}
