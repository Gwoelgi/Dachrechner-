<div align="center">

<img src="icon-192.png" width="96" alt="Dachrechner">

# Dachrechner

**Roof calculator and cutting-plan program for carpenters.**

Enter the dimensions — timber list, cutting plans, connection details, drawings and a PDF plan are produced automatically.
Runs in the browser and as an app on iPhone, iPad, Android, Mac and Windows. No account, no server.

[![Open](https://img.shields.io/badge/%E2%96%B6%20Open-Web%20app-C8102E?style=for-the-badge&labelColor=262A2E)](https://gwoelgi.github.io/Dachrechner-/)
[![Donate](https://img.shields.io/badge/%E2%98%95%20Support-Donate-262A2E?style=for-the-badge&labelColor=3E5C76)](https://donate.stripe.com/9B614nbxHfRagz05IQgYU05)

<img src="docs/vorschau.png" alt="Input, drawings, cutting plan and timber list" width="100%">

<sub><a href="README.md">🇩🇪 Deutsch</a> · 🇬🇧 English</sub>

</div>

> [!NOTE]
> **Test phase:** This version is an early test to try the app in daily use and improve it. Later it may also appear on the App Store and Google Play. Feedback, bugs and requests are welcome — just open an [issue](../../issues).

> The app is in German and English. Switch the language at the top under **Projects → Sprache / Language**. The English version translates menus, inputs, lists and help. The component names (e.g. *Sparren*, *Fußpfette*), the drawings and the PDF plan stay in German carpentry terms, so the list and the plan always match.

## How it looks

<table>
<tr>
<td width="40%" align="center"><img src="docs/demo.gif" width="300" alt="Create a hip roof, change the pitch, plans and lists"><br><sub>Create a hip roof, change the pitch — everything recalculates instantly</sub></td>
<td width="60%" align="center"><img src="docs/desktop.png" alt="Dachrechner on a computer"><br><sub>In the browser on a Mac or Windows PC</sub></td>
</tr>
</table>

### PDF plan

A4 landscape with a title block on every page — ready to print or send.

<table>
<tr>
<td align="center"><img src="docs/pdf-uebersicht.png" alt="Overview with top view"><br><sub>Overview with top view</sub></td>
<td align="center"><img src="docs/pdf-abbundplan.png" alt="Cutting plan"><br><sub>Cutting plan per component</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/pdf-verbindungen.png" alt="Connection details"><br><sub>Connection details with dimensions</sub></td>
<td align="center"><img src="docs/pdf-holzliste.png" alt="Timber list"><br><sub>Timber list with order lengths</sub></td>
</tr>
</table>

## Features

| | |
|---|---|
| 🏠 **Four roof types** | Free-standing mono-pitch, mono-pitch lean-to on an existing building (existing purlin or new wall purlin), gable roof and hip roof. |
| 🪵 **Automatic framing** | Number and spacing of rafters, eaves, centre and ridge purlins, posts with tenons, sole plate and braces. Long purlins get a lap joint over a post. |
| 📐 **Complete hip roofs** | Hip rafters with seat cut and backing, jack rafters with cheek cuts, hip centre rafters and a purlin frame with corner laps. |
| 📏 **Cutting plans per component** | All measurements from the start of the beam (0); mortises, birdsmouths and laps each given as from–to, plus the rafter layout on the purlins. Rafters measured from top or bottom edge, starting at the eaves or the ridge. |
| 🔩 **Connection details** | Birdsmouth, tenon and mortise, lap joint, corner lap, brace and hip seat — each with its own dimensions and angles. |
| ✏️ **Drawings** | Top view, section and elevation with dimensions. |
| 📋 **Timber list** | Cross-section, length overall, order length, running metres and m³. |
| 🧱 **Battens & tiles** | Tile selection (Erlus, Jungmeier, Creaton, Nelskamp, Braas) with batten gauge and cover width, batten layout from the rafter end and tile count. If the gauge doesn't work out, you get a suggestion for the eaves overhang. |
| 🚪 **Cladding** | Board-and-batten cladding per side with rails, studs and a door opening, including a cutting list. |
| 💶 **Costs** | Material costs net and gross from your own prices. |
| 🖨️ **PDF plan** | A4 landscape with a title block (company, project, customer, drawer, date, plan no.). Pages selectable individually. |
| 💾 **Projects** | Save, copy, back up and move to other devices. |

## Install

The app is not downloaded from an app store — you add it to your home screen straight from the website. Takes under a minute.

### iPhone / iPad

1. Open **Safari** (not Chrome or another app) and go to: **https://gwoelgi.github.io/Dachrechner-/**
2. Tap the **share icon** at the bottom — the square with an arrow pointing up. On some iOS versions it sits behind the **three dots "…"** next to the address bar.
3. Scroll **down** a little in the menu and tap **"Add to Home Screen"**.
4. Keep or change the name. If there is an **"Open as web app"** toggle, leave it on.
5. Tap **"Add"** at the top right.
6. Done — the **Dachrechner** icon is now on your home screen. Always start the app from that icon.

### Android

1. Open **Chrome** and go to: **https://gwoelgi.github.io/Dachrechner-/**
2. Tap the **three dots ⋮** at the top right.
3. Choose **"Install app"** or **"Add to Home screen"**.
4. Confirm with **"Install"** / **"Add"**.
5. Done — the icon is on your home screen.

### Windows PC or Mac with Chrome or Edge

1. Open the link in **Chrome** or **Edge**: **https://gwoelgi.github.io/Dachrechner-/**
2. Click the **install icon** on the right of the address bar (a screen with an arrow).
   If you can't see it: **Chrome:** menu ⋮ → "Cast, save and share" → "Install page as app". **Edge:** menu … → "Apps" → "Install this site as an app".
3. Click **"Install"**.
4. Done — the app opens in its own window and appears in the Start menu / Launchpad.

### Mac with Safari

1. Open the link in **Safari**: **https://gwoelgi.github.io/Dachrechner-/**
2. In the menu bar choose **"File"** → **"Add to Dock …"**.
3. Click **"Add"**.
4. Done — the app sits in your Dock.

After installing, the app also works **offline**. Updates arrive automatically: fully close the app and open it again.

## Notes

- All measurements in cm, heights above ground ±0.
- Projects are stored only on the device. Use "Back up all projects" and "Load projects" to move them.
- **On a PC or Mac** the data is stored permanently too — in that browser on that computer. Chrome, Edge and Safari each keep their own data. Clearing the browser data ("cookies and site data") deletes it, and a private window stores nothing. Move everything between phone and PC with "Back up all projects" and "Load projects".
- Tile values are approximate manufacturer figures — check them on site against the tiles delivered.
- The Dachrechner is no substitute for structural engineering. Check cross-sections and spacings before cutting, or have them checked.

## License

© 2026 Gwoelgi — **All rights reserved.** Using the app via the web address is free. Copying, modifying, redistributing or publishing the code under another name is not permitted without permission. See the [LICENSE](LICENSE) file.

## Support

The Dachrechner is free. If it saves you work, I'd be glad of a ⭐ here on GitHub or a small donation:

<a href="https://donate.stripe.com/9B614nbxHfRagz05IQgYU05"><img src="https://img.shields.io/badge/%E2%98%95%20Donate-any%20amount-C8102E?style=for-the-badge&labelColor=262A2E" alt="Donate"></a>

Also by me: **[Zeiterfassung](https://github.com/Gwoelgi/Zeiterfassung)** — time clock with a PDF timesheet · **[Holzrechner](https://github.com/Gwoelgi/Holzrechner)** — solid m³, volume table and timber list for foresters. · **[Zimmerer-Rechner](https://github.com/Gwoelgi/Zimmerer-Rechner)** — angles, 3-4-5, roof, stairs and spacing for carpenters
