# Changelog

All notable changes to this app. Versions follow [semantic versioning](https://semver.org).

## [1.2.0] - 2026-12-09

- Data balance: a band on Now shows how much data is left on the box's SIM and how long it should last. About 4 times a day the app sends your network's balance code from the box, and between replies it counts down by what the box uses, so the figure is marked as an estimate until the next reply.
- The balance shows in the status notification too ("~7.8 GB left"). You get a notice at 1 GB left and the day before the data expires. Both can be turned off in the band's sheet.
- Tap the band for Check now, Enter it myself (data left and expiry date, for networks with no code), and the network's own reply when the app can't find a figure in it.
- MTN boxes use *323*4# unless you've saved your own balance code on USSD.
- Unlimited plans: when the network says the SIM has no data bundle, the sheet offers "It's an unlimited plan: hide this", which hides the band and stops the checks for that box. Saving a balance code brings it back.
- USSD on routers: codes now go through the router's own USSD route, so replies come back in plain text.

## [1.1.4] - 2026-11-18

- Usage: the app now keeps the box's own count for every month, not just the month in progress. The box forgets a month when the next one starts, so before this, a month's total in Year and All would drop back to what the app recorded once that month ended.
- The box keeps no total from before this month, so Year and All can't show earlier months the app wasn't there for.

## [1.1.3] - 2026-11-17

- Usage: Year and All now include everything the box counted this month, not only what the app recorded since it was installed. Before, a year could show less than its own month. When the box's month starts on the 1st, this month's bar is the box's own count, and the line under the total says so.
- The tab bar: each tab is sized to its label, so the highlight never touches a long one like "Messages".
- Lists fade out just above the tab bar instead of running under it and showing below it.

## [1.1.2] - 2026-11-17

- Usage: a router could show tens of GB too many for one hour. When one of its readings fell back to another of its counters, the app took the difference as data. Readings now only compare with the same counter, a counter going down only counts as a restart when the box really restarted, and no jump faster than 4G is counted. Hours already recorded above 20 GB keep only this phone's exact share.
- Usage: what the box carried while your phone was away is now spread over those hours, instead of landing in the hour the phone came back.
- Usage: "This is mine" on a device's record works. Tapping it did nothing before. This phone's own record no longer offers it, since this phone is always yours.
- Settings: the MiFi's Connect automatically and UPnP switches work. Tapping them did nothing before.

## [1.1.1] - 2026-11-17

- The update notice now stands on its own in the notification shade. Android 15 had folded it in under the battery notice.
- Opening the app always looks for a new version if it hasn't found one yet, even after the phone restarts.
- After you allow updates from this app in Android's settings, the update carries on by itself when you come back.
- Expand the battery notification to see who is connected right now: you first, then one more by the name you gave it, and how many others. Addresses are never shown there.
- Button labels no longer break onto two lines with large phone text. Two that don't fit side by side stack instead.

## [1.1.0] - 2026-11-17

- New USSD tab. Check balance is its first option, then codes you sent before, then any code. Set your network's balance code once if it isn't MTN.
- Messages: pick several texts (tap Select, or long-press one) to mark them read, mark them unread, or delete them. Read all marks every text read. A single text can be marked unread too. Unread marks are kept on your phone, because neither box can set one.
- Block a device from its record in Usage, and unblock it. The app writes the box's own Wi-Fi block list and reads it back before it says it worked. On a router this restarts the Wi-Fi for a few seconds and turns off WPS, which the router keeps off while blocking.
- Usage: this month's total now comes from the box's own counter, so it includes everything used before the app started recording.
- Usage: other devices show how long they were on, and "at least" an amount when it can be told apart. They no longer all show the same range.
- Usage: the period picker glides between Day, Week, Month, Year and All, like the tab bar.
- New texts stay in the notification shade in their own group. Before, Android tucked them under the battery notification.
- Joining another box's Wi-Fi shows that box straight away. A MiFi and a router can share one address, so the app now notices the Wi-Fi itself changed.
- Coming back to the app no longer hides the tabs while the box's session renews.
- Updates: a new version shows as a bar on Now and as a notification with an Update button. One tap downloads it, with progress in the status bar, and Android asks you to confirm once. The app looks every 6 hours, and when you open it.

## [1.0.0] - 2026-11-17

The first release.

- MiFi battery percentage as the status-bar icon, checked every 5 minutes, with one alert at 20%.
- Now: a battery dial (signal on a router), live download and upload averaged over 3 seconds, the last minute as a chart, signal, delay and today's data.
- Messages: the box's texts as Android notifications, with an unread badge. Reply, write, delete, and send balance codes (USSD).
- Usage: day, week, month, year and all time. Exact for this phone, a least-to-most range for other devices. Kept until you clear it, and exportable as CSV.
- Settings: Wi-Fi sleep, network mode, connect and disconnect, UPnP, restart, shut down and factory reset.
- Signs in once and stays signed in. The password is encrypted with the Android Keystore.
- The screens update themselves from signed releases. A new app version installs with one tap.
- Supports ZTE goform MiFis (such as the MTN U10LS) and Tozed ZLT home routers.

[1.1.2]: https://github.com/hebronmimam/mifi-app/releases/tag/v1.1.2
[1.1.1]: https://github.com/hebronmimam/mifi-app/releases/tag/v1.1.1
[1.1.0]: https://github.com/hebronmimam/mifi-app/releases/tag/v1.1.0
[1.0.0]: https://github.com/hebronmimam/mifi-app/releases/tag/v1.0.0
