---
title: "Audiobookshelf on Android: official app vs Unabridged"
heading: "An alternative Audiobookshelf app for Android"
description: "Compare the official Audiobookshelf Android app with Unabridged, a free open source client with on-device read along, offline playback and Audible in the same library."
summary: "How Unabridged compares with the official Audiobookshelf Android app."
order: 5
published: 2026-12-30
updated: 2026-12-30
---

[Audiobookshelf](https://www.audiobookshelf.org) already has a strong official Android app on Google Play and GitHub. If you only listen to your own Audiobookshelf server and want Android Auto or built-in podcast management, the official app is usually the right choice.

[Unabridged](/) is a free, open source Android app that we make. It connects to Audiobookshelf alongside Audible and local files, and adds on-device read along. You can keep both apps installed on the same phone.

| | Official Audiobookshelf app | Unabridged |
|---|---|---|
| Google Play | Yes | No, signed APK with in-app updates |
| Offline downloads and progress sync | Yes | Yes |
| Android Auto | Yes | Not yet |
| On-device read along | No | Yes |
| Audible and Audiobookshelf in one library | No | Yes |
| Matching Mac, Windows and Linux app | No official desktop app | Yes |

## When to try Unabridged

- **Read along without an ebook.** Unabridged transcribes the audio on your phone and highlights each line as the narrator speaks. Audio isn't sent to any cloud service. See [how read along works](/guides/audible-read-along/).
- **Audible and Audiobookshelf together.** If you still have books on Audible while moving your collection to Audiobookshelf, you can browse, download and play both in one place, or switch to just Audiobookshelf with one tap. See [using Audible and Audiobookshelf together](/guides/audible-and-audiobookshelf-together/).
- **The same app on your computer.** Pick up on Android where you left off on [Mac, Windows or Linux](/guides/audiobookshelf-desktop-app/).

## What works with Audiobookshelf on Android

- Stream straight from your server, or download books to your phone for offline listening
- Keep your library, covers, chapters and bookmarks cached on your phone when offline
- Sync listening progress, finished status and bookmarks back to your server, queueing offline listens until you reconnect
- Reconcile listening positions when you switch between devices
- Speed controls (0.75× to 2.5×), sleep timer, chapter navigation and on-device read along

## Install and connect on Android

Unabridged needs Android 8.0 or later.

1. On your phone, open [unabridged.cc](/#install-top), choose the **Android** tab and download the APK.
2. Open the APK and allow your browser to install it once.
3. Open Unabridged and choose **Connect Audiobookshelf** (or open **Settings → Audiobookshelf** if you already signed in to Audible).
4. Enter your server's address and sign in with your Audiobookshelf username and password.

If your server uses plain HTTP on Tailscale or home Wi-Fi, Unabridged warns you before sending your password so you only allow it on a private network you trust.

## What to know first

Unabridged is unofficial and still young on Android. It isn't on Google Play yet, doesn't support Android Auto yet, and focuses on audiobooks rather than full podcast management or server administration. If those matter most to you, stick with the official Audiobookshelf app.
