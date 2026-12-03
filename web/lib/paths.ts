// Links and fetches must include the base path when the site lives under /govstocks on GitHub Pages.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const dataUrl = (file: string) => `${BASE_PATH}/data/${file}`;
// Shown in the header and metadata. Set NEXT_PUBLIC_SITE_NAME / NEXT_PUBLIC_SITE_URL once a domain is chosen.
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? "GovStocks";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ameto25.github.io/govstocks";
