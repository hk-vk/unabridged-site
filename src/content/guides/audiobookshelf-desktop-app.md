---
title: "Audiobookshelf desktop app for Mac, Windows and Linux"
heading: "How to use Audiobookshelf on Mac, Windows and Linux"
description: "Audiobookshelf has no official desktop app. Compare the web player with Unabridged, a free open source desktop client with offline downloads, progress sync and read along."
summary: "The web player and a native desktop client compared."
order: 4
published: 2026-12-30
updated: 2026-12-30
---

[Audiobookshelf](https://www.audiobookshelf.org) is an open source server for self-hosted audiobooks and podcasts. It has official apps for Android and iOS, and a web player for browsers, but no official desktop app.

On Mac, Windows or Linux, you can listen in the browser or use a desktop client such as [Unabridged](/), the free and open source app that we make.

| | Audiobookshelf web player | Unabridged |
|---|---|---|
| Works on | Any browser | macOS 14+ (Apple silicon), Windows 10/11, Linux |
| Offline downloads | No | Yes |
| Progress and bookmark sync | Yes | Yes, including offline listening |
| Mini player and system media keys | Browser tab only | Yes |
| On-device read along | No | Yes |
| Upload and server admin | Yes | No |

## Listen in the browser

Open your server's address in any browser, sign in and press play. There's nothing to install, and the web interface is still the place to upload books, scan libraries, edit metadata and manage users.

The catch is that browser playback needs a live connection to your server, and your audiobook lives inside one more browser tab.

## Use a native desktop app

[Unabridged](/) connects directly to your Audiobookshelf server and keeps your library in a native desktop app. You don't need an Audible account to use it.

You can:

- stream books immediately, or download them to listen offline
- keep your place, finished state and bookmarks synced with your server
- listen offline and have your progress sync automatically when the server is reachable again
- keep a floating mini player above your work, with system media controls and chapter navigation
- [read along](/guides/audible-read-along/) as the narrator speaks, transcribed on your own computer with no ebook needed
- keep your [Audible library and local M4B/MP3 files](/guides/audible-and-audiobookshelf-together/) in the same app if you want

### Connect your server

1. [Install Unabridged](/#install-top) for Mac, Windows or Linux.
2. On the welcome screen, choose **Connect Audiobookshelf** (or open **Settings → Account** if you already use Unabridged).
3. Enter the same address you open Audiobookshelf with in your browser, then sign in with your server username and password.

Your password goes straight to your server to request tokens and isn't stored by Unabridged.

### HTTPS, Tailscale and home networks

Unabridged prefers HTTPS. If your server only runs over plain HTTP on a private network — such as a local IP on home Wi-Fi or a [Tailscale](https://tailscale.com) address like `http://audiobookshelf:13378` — Unabridged warns you clearly before signing in so you can confirm you trust the network.

## What to know first

Unabridged is unofficial and isn't made or supported by the Audiobookshelf team. It focuses on listening: you still use Audiobookshelf's web interface for uploading files, matching metadata, managing users and configuring libraries.

On macOS, Unabridged currently requires an Apple silicon Mac (M1 or later) on macOS 14+. Intel Macs should use the web player.

## Which one should you use?

- **You're managing your server or only listen at your desk while online:** use the Audiobookshelf web player.
- **You want offline downloads, a mini player, media keys or read along on desktop:** use [Unabridged](/#install-top).
