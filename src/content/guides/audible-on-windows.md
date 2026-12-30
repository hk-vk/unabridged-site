---
title: "Audible on Windows 11 and 10: what still works"
heading: "How to listen to Audible on Windows"
description: "The Audible app for Windows was discontinued. See what still works on Windows 11 and 10, from the web player to a free native Audible app with offline listening."
summary: "What happened to the Audible app, and what to use now."
order: 2
published: 2026-12-30
updated: 2026-12-30
---

Audible no longer offers a listening app for Windows. On Windows 10 or 11 you can use its web player, or install a third-party app such as Unabridged, the free and open source one we make.

## What happened to the Audible app for Windows?

It went away twice:

- **January 2022:** Audible [discontinued its Windows 10 app](https://www.ghacks.net/2022/01/19/audible-app-for-windows-has-been-discontinued-company-advises-users-to-switch-to-the-cloud-player-or-mobile-apps/) and pointed people to the web player and phone apps.
- **March 2025:** Microsoft ended support for Android apps from the Amazon Appstore on Windows 11. That [closed the other route](https://help.audible.ca/s/article/audible-app-download-discontinued-on-win11), which was running Audible's Android app.

Older guides still tell you to get Audible from the Microsoft Store or the Amazon Appstore. Those steps are out of date.

You may also see AudibleSync. It's for moving books to devices such as MP3 players, not for everyday listening on your PC.

## Listen in the browser

Go to [audible.com](https://www.audible.com), or your own country's Audible site, sign in, open your library and press play. It works on any PC and needs no setup.

You need to be online, and the player is one more tab to lose.

## Listen in a Windows app

[Unabridged](/) is a native app for the Audible library you already have. You can:

- stream a book, or download it to listen offline
- pick up where you left off on your phone, and the other way round
- pause and skip from Windows' media controls and the taskbar preview
- keep a small player on top of your other windows
- [read along](/guides/audible-read-along/) as the narrator speaks
- connect an [Audiobookshelf server](/guides/audiobookshelf-desktop-app/) or add your own [MP3 and M4B audiobooks](/guides/play-m4b-audiobooks/)

### Install Unabridged on Windows

You need 64-bit Windows 10 or 11. You don't need admin rights. Paste this into PowerShell:

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://github.com/hk-vk/unabridged/releases/latest/download/install.ps1 | iex"
```

If you'd rather use a normal installer, download the file ending in `windows-x64-setup.exe` from [GitHub releases](https://github.com/hk-vk/unabridged/releases/latest).

The installer isn't code-signed yet, so Windows SmartScreen may warn you about it. To continue, choose **More info**, then **Run anyway**. The [source code](https://github.com/hk-vk/unabridged) is public if you want to check it first.

Then open Unabridged, pick your Audible store and sign in with Amazon in your browser. Your library appears when you're done.

## What to know first

Unabridged is unofficial. It isn't made or supported by Audible, so a change on Audible's side can break something until we update the app. Some titles, such as certain Dolby Atmos releases, use a kind of protection it doesn't support. Play those in Audible's own app or on its website.

## Which one should you use?

Use the web player if you can't install apps on your PC or rarely listen there. If you listen while you work, travel with a laptop or want read along, [install Unabridged](/#install-top).
