/**
 * Storage2U hosted Checkout branding.
 * Logo/icon file IDs are mode-specific (test vs live) — only set via env when uploaded
 * in the matching Stripe mode. Colors always apply.
 */
export const STRIPE_CHECKOUT_BRANDING = {
  displayName: "Storage2U",
  backgroundColor: "#fcf8ff",
  buttonColor: "#6b38d4",
  borderStyle: "rounded" as const,
  logoFileId: process.env.STRIPE_BRAND_LOGO_FILE_ID?.trim() || null,
  iconFileId: process.env.STRIPE_BRAND_ICON_FILE_ID?.trim() || null,
}

export function getCheckoutBrandingSettings() {
  const branding: {
    display_name: string
    background_color: string
    button_color: string
    border_style: "rounded"
    logo?: { type: "file"; file: string }
    icon?: { type: "file"; file: string }
  } = {
    display_name: STRIPE_CHECKOUT_BRANDING.displayName,
    background_color: STRIPE_CHECKOUT_BRANDING.backgroundColor,
    button_color: STRIPE_CHECKOUT_BRANDING.buttonColor,
    border_style: STRIPE_CHECKOUT_BRANDING.borderStyle,
  }

  if (STRIPE_CHECKOUT_BRANDING.logoFileId) {
    branding.logo = { type: "file", file: STRIPE_CHECKOUT_BRANDING.logoFileId }
  }
  if (STRIPE_CHECKOUT_BRANDING.iconFileId) {
    branding.icon = { type: "file", file: STRIPE_CHECKOUT_BRANDING.iconFileId }
  }

  return branding
}
