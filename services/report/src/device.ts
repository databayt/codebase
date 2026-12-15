/** The browser, system and kind of device, read from the user agent (and from client hints when the app sends them). */

export interface Device { browser?: string; os?: string; form: "phone" | "tablet" | "desktop" }

const major = (v: string | undefined) => v?.split(".")[0];

// Order matters: every Chromium browser also says Chrome, and Chrome also says Safari.
const BROWSERS: Array<[string, RegExp]> = [
  ["Edge", /\bEdg(?:e|A|iOS)?\/([\d.]+)/],
  ["Opera", /\b(?:OPR|OPiOS)\/([\d.]+)/],
  ["Samsung Internet", /\bSamsungBrowser\/([\d.]+)/],
  ["WhatsApp", /\bWhatsApp\/([\d.]+)/],
  ["Facebook", /\bFBAV\/([\d.]+)/],
  ["Instagram", /\bInstagram ([\d.]+)/],
  ["Firefox", /\b(?:Firefox|FxiOS)\/([\d.]+)/],
  ["Chrome", /\b(?:Chrome|CriOS)\/([\d.]+)/],
  ["Safari", /\bVersion\/([\d.]+).*\bSafari\//],
];

function osOf(ua: string): string | undefined {
  const ios = ua.match(/\b(?:iPhone|iPad|iPod)\b.*?\bOS (\d+)(?:_(\d+))?/);
  if (ios) return `${/iPad/.test(ua) ? "iPadOS" : "iOS"} ${ios[1]}${ios[2] ? `.${ios[2]}` : ""}`;
  // Chrome freezes Android at "10; K" and macOS at 10_15_7, so those two versions say nothing.
  const android = ua.match(/\bAndroid (\d+)/);
  if (android) return /Android 10; K\b/.test(ua) ? "Android" : `Android ${android[1]}`;
  if (/\bWindows NT\b/.test(ua)) return "Windows";
  const mac = ua.match(/\bMac OS X (\d+)[._](\d+)/);
  if (mac) return mac[1] === "10" && mac[2] === "15" ? "macOS" : `macOS ${mac[1]}.${mac[2]}`;
  if (/\bCrOS\b/.test(ua)) return "ChromeOS";
  if (/\bLinux\b/.test(ua)) return "Linux";
  return undefined;
}

export function parseDevice(ua: string | undefined, hints: { os?: string; touch?: boolean; screen?: string } = {}): Device {
  const s = ua ?? "";
  let browser: string | undefined;
  for (const [name, re] of BROWSERS) {
    const m = s.match(re);
    if (m) { browser = [name, major(m[1])].filter(Boolean).join(" "); break; }
  }
  const os = hints.os || osOf(s);
  const width = Math.min(...(hints.screen?.split("x").map(Number) ?? [Number.POSITIVE_INFINITY]));
  // An iPad on Safari says it is a Mac; the touch screen gives it away.
  const padAsMac = hints.touch === true && /\bMacintosh\b/.test(s);
  const form = /\biPad\b|\bTablet\b/.test(s) || padAsMac || (/\bAndroid\b/.test(s) && !/\bMobile\b/.test(s) && width >= 600)
    ? "tablet"
    : /\bMobi|\biPhone\b|\bAndroid\b/i.test(s) ? "phone" : "desktop";
  return { browser, os: padAsMac && !hints.os ? "iPadOS" : os, form };
}
