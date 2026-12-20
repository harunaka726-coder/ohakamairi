export const SITE_URL = (
  process.env.NEXT_PUBLIC_APP_URL || "https://pocketmemorial.harunakajima.com"
).replace(/\/+$/, "");

export const SITE_NAME = "ポケットメモリアル";

export const SITE_TITLE =
  "ポケットメモリアル｜スマホでできる静かなお墓参り（ログイン不要）";

export const SITE_DESCRIPTION =
  "ログイン不要・無料で使えるスマホのお墓参り・追悼Webアプリ。お供えや線香、お掃除など、いつでも静かに故人を偲ぶ時間を持てます。";

/** 1200×630. Replace public/og-image.png with the final artwork when ready. */
export const OG_IMAGE = "/og-image.png";
