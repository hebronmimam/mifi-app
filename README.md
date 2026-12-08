<h1 align="center">MiFi</h1>

<p align="center">
  An Android app for pocket MiFis and 4G home routers.<br>
  Battery in your status bar, live speed, texts, data used per device, and every setting, without opening the box's web page.
</p>

<p align="center">
  <a href="https://github.com/hebronmimam/mifi-app/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/hebronmimam/mifi-app?style=flat-square&color=BCF500&labelColor=1A1B1F"></a>
  <a href="https://github.com/hebronmimam/mifi-app/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/hebronmimam/mifi-app/total?style=flat-square&color=6CC9FF&labelColor=1A1B1F"></a>
  <img alt="Android 7.0 and up" src="https://img.shields.io/badge/Android-7.0%2B-F1F2F5?style=flat-square&labelColor=1A1B1F">
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/github/license/hebronmimam/mifi-app?style=flat-square&color=F1F2F5&labelColor=1A1B1F"></a>
</p>

<p align="center">
  <a href="https://github.com/hebronmimam/mifi-app/releases/latest"><b>Download the APK</b></a>
  &nbsp;·&nbsp;
  <a href="#install">Install</a>
  &nbsp;·&nbsp;
  <a href="#supported-devices">Supported devices</a>
  &nbsp;·&nbsp;
  <a href="#feedback-and-feature-requests">Feedback</a>
</p>

<p align="center">
  <img src="docs/screenshots/now.png" width="19%" alt="Now: battery dial, download and upload speed, the last minute, signal, delay and today's data">
  <img src="docs/screenshots/messages.png" width="19%" alt="Messages: the box's texts, with an unread badge">
  <img src="docs/screenshots/usage.png" width="19%" alt="Usage: data used this month, split by device">
  <img src="docs/screenshots/settings.png" width="19%" alt="Settings: internet, Wi-Fi and battery options">
  <img src="docs/screenshots/router.png" width="19%" alt="Now, for a home router: signal dial instead of battery">
</p>

<p align="center"><sub>Screenshots use made-up demo data.</sub></p>

## Before and after

The same MiFi, on the same phone, a minute apart.

| Before: the box's own page at `192.168.0.1` | After: this app |
|---|---|
| <img src="docs/screenshots/before-web-page.png" width="320" alt="The MiFi's own web page in Chrome on a phone: a desktop layout shrunk to fit, small text and buttons, no battery percentage"> | <img src="docs/screenshots/after-app.png" width="320" alt="The app on the same phone: battery at 73% and charging, download 5.9 Mbps, upload 1.0 Mbps, and the last minute as a chart"> |
| A desktop page shrunk to fit. You pinch to read it, and the battery is a tiny icon with no number. | The battery as a number, live speed, and everything else one tap away. |

## Features

| Feature | What it does |
|---|---|
| **Battery in the status bar** | The MiFi's battery percentage is the notification icon, so you see it without opening anything. One alert at 20%. |
| **Live speed** | Download and upload right now, with the last minute as a chart. |
| **Texts** | New texts on the box arrive as normal Android notifications. Read, reply, write and delete, one at a time or several at once. Mark texts unread, or read all. |
| **USSD** | Check your balance in one tap, or send any network code and read the reply. |
| **Data used** | This month's total from the box's own counter. Day, week, month, year or all time, and who was on when. Kept until you clear it. Export it as CSV. |
| **Block devices** | Keep a device off the box's Wi-Fi, and let it back on, from the app. |
| **Settings** | Wi-Fi sleep, network mode, connect and disconnect, UPnP, restart, shut down and factory reset. |
| **Stays signed in** | Type the admin password once. It stays on your phone, encrypted by Android. |
| **Updates itself** | New screens install by themselves. A new app version shows in the app and in your status bar, with a one-tap Update. |
| **Nothing changed on the box** | It uses the box's own web API. No firmware changes and nothing installed on the MiFi or router. |

## Install

1. Download `mifi-<version>.apk` from the [latest release](https://github.com/hebronmimam/mifi-app/releases/latest) on your phone.
2. Open it. If Android asks, allow your browser or file manager to install unknown apps.
3. Join your MiFi's or router's Wi-Fi and open the app. It finds the box on its own.
4. Type the box's admin password once. That's the password for the box's web page (often on a sticker under the battery), not the Wi-Fi password.
5. Allow notifications so the battery shows in the status bar and new texts reach you.

The app is not on the Play Store. Every release is built from this repository and signed with the same key, so updates install over the top.

## Supported devices

| Device | Status |
|---|---|
| ZTE-based pocket MiFis (goform web API), such as the MTN U10LS | Tested |
| Tozed ZLT home routers, such as MTN-branded X100 Pro family units | Tested |
| Other ZTE MiFis with the same web page | Likely to work. [Tell me](#feedback-and-feature-requests) how it goes. |

If your box isn't listed, the app says so instead of guessing. Feature requests for other boxes are welcome.

### Make it work with your box

Every box speaks its own web API, so I need one in my hands to add it. You can buy me one of the same model, or post me your own and I'll send it back when the app supports it. [Message me first](#feedback-and-feature-requests) so we can agree on the model and the details before anything is sent.

## How it works

**Speed is live traffic, not a speed test.** About once a second the app asks the box how many bytes it moved, for every device connected to it. Boxes add to that count in bursts, so the app shows the average of the last 3 seconds. When nothing is downloading, it reads close to 0.

**Data used per device.** Neither box counts data per device. They only count the whole SIM. So this phone's data is exact (Android counts it), and every other device shows how long it was on. When a device was the only other one online, the app can also say it used at least that much. This month's total is the box's own counter, so it includes what was used before you installed the app.

**Battery checks.** A small foreground service checks every 5 minutes, every minute while the battery is low or the internet is down, and every 15 minutes in battery saver.

**Talking to the box.** Web pages served over `https` can't reach a plain-`http` address on your Wi-Fi, so the screens are HTML and every call to the box goes through the Android app's native layer. The details are in [docs/PROTOCOL.md](docs/PROTOCOL.md).

## Privacy

- Everything stays on your phone. No accounts, analytics or ads, and no servers of mine.
- The admin password is encrypted with a key held in the Android Keystore. It is never logged or backed up.
- The only connections outside your Wi-Fi are GitHub, to check this repository for updates; Fontshare, for the fonts; and a bare connection to Cloudflare's or Google's DNS (`1.1.1.1`, `8.8.8.8`) to time the delay. No data is sent in that one.

## Permissions

| Permission | Why |
|---|---|
| Internet, network state | Talk to the box on your Wi-Fi, and check GitHub for updates |
| Notifications | Battery in the status bar, new texts, the 20% alert |
| Foreground service, wake lock, start at boot | Keep the battery icon current, also after a restart |
| Ignore battery optimisation (asked, optional) | Stop Android from pausing the battery checks |
| Install packages | Install a new version you downloaded from inside the app |

## FAQ

<details>
<summary><b>It says it can't find the box.</b></summary>

Join the MiFi's or router's Wi-Fi first. The app only talks to the box over its own Wi-Fi, never over mobile data.
</details>

<details>
<summary><b>Which password does it want?</b></summary>

The admin password for the box's web page, not the Wi-Fi password. On many MiFis it's on a sticker under the battery, and the default is often `admin`.
</details>

<details>
<summary><b>The box locked me out after a wrong password.</b></summary>

The box locks sign-in after a few wrong tries. The app shows how long until you can try again, and never retries a rejected password on its own.
</details>

<details>
<summary><b>Why does another device show hours instead of data?</b></summary>

The box doesn't count data per device. See [How it works](#how-it-works).
</details>

<details>
<summary><b>Does it change anything on my MiFi?</b></summary>

Only the settings you change in the app, through the same web API the box's own page uses. Nothing else is installed or modified.
</details>

## Building

You need JDK 17 and the Android SDK (API 35).

```bash
./gradlew assembleDebug testDebugUnitTest
```

To work on the screens in a desktop browser, serve `app/src/main/assets/web` and open `index.html`. `dev.js` stands in for the phone with made-up data. Add `?s=router`, `signin`, `wifi`, `low` or `dropped` to see the other states. `dev.js` is left out of the APK.

### Project layout

```
app/src/main/java/…/mifi   Android shell: WebView, native bridge, device clients, battery service
app/src/main/assets/web    The screens: index.html, app.css, app.js
docs/PROTOCOL.md           How the app talks to each box
keys/web-bundle.pub        Public key that checks screen updates
tools/release.mjs          Builds, signs and publishes a release
```

### Updates

The app checks this repository's releases every 6 hours, and when you open it. When it finds a newer `web-<n>.zip`, it checks the zip's signature against `keys/web-bundle.pub` and swaps the screens in without asking. If the signature doesn't match, the zip is never loaded. A new app version is an APK on a `v<version>` release. The app shows a bar on Now and a notification with an Update button. One tap downloads it, and then Android asks you to confirm.

### Releasing

Signing keys live outside the repository:

- Set `mifi.signing` in your user `gradle.properties` to a properties file with `storeFile`, `storePassword`, `keyAlias` and `keyPassword`.
- Point `MIFI_WEB_KEY` at the PKCS#8 private key whose public half is `keys/web-bundle.pub`.

```bash
node tools/release.mjs --publish            # app + screens, tagged v<versionName>
node tools/release.mjs --web-only --publish # screens only, tagged web-<n>
```

Bump `web` in `assets/web/version.json` for new screens. Bump `versionCode` and `versionName` in `app/build.gradle.kts` for a new app.

## Contributing

Bug reports, device reports and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Report security problems privately, as [SECURITY.md](SECURITY.md) explains.

## Feedback and feature requests

Found a problem, or want the app to do something new? Message me on [WhatsApp](https://wa.me/2348149322169) or [Facebook](https://www.facebook.com/hebronmimam), or [open an issue](https://github.com/hebronmimam/mifi-app/issues/new/choose).

## Show love

The app is free and stays free. If it saves you a walk to the MiFi, you can [send a gift on Selar](https://selar.com/showlove/hebronmimam). It's also in the app, under Settings → This app.

## Who made this

I'm [Hebronmimam](https://hebronmimam.com), a WordPress systems designer and developer in Calabar, Nigeria. Most days I build Bricks and WordPress sites for agencies and businesses, and [Mimam's Var](https://mv.hebronmimam.com), a design system plugin for Bricks.

This app started small. I only wanted to know how much battery my MiFi had left without picking it up or opening its web page. So the first idea was just that: the percentage, in my status bar.

Then I kept wanting more. I wanted to see how fast the internet was right now, so live speed came in. The texts and balance replies sat on the MiFi where I never saw them, so they started arriving on my phone like any other message. I wanted to know which device was using the data, so usage came in, day by day and device by device. Every setting I used to pinch and zoom for on the MiFi's page moved into the app too. I also use a home router, so the app learned that as well.

That's how a battery percentage became the app it is now: everything I do with my MiFi and router, in one place on my phone. I built it for myself first, and I'm sharing it so you can use it too.

If you have a site to build or fix, [hebronmimam.com](https://hebronmimam.com) is where to start.

## Credits

- The first version, a battery-only app, was started with ChatGPT. This app grew from it.
- Built with Claude.
- The screens use Panchang and Switzer from [Fontshare](https://www.fontshare.com), loaded at run time and not included here. Offline, the phone's system font stands in.

## Licence

MIT. See [LICENSE](LICENSE).
