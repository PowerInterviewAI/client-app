<div align="center">

<img src="public/logo.png" alt="Power Interview AI logo" width="96" height="96" />

# Power Interview AI

**Practise before the interview. Get help during it.**

A desktop app that runs realistic mock interviews with a scored report,<br />
and gives you live, private AI suggestions during the real call.

[![Latest release](https://img.shields.io/github/v/release/PowerInterviewAI/client-app?label=release&color=f97316&sort=semver&cacheSeconds=3600)](https://github.com/PowerInterviewAI/client-app/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/PowerInterviewAI/client-app/total?color=22c55e&cacheSeconds=3600)](https://github.com/PowerInterviewAI/client-app/releases)
[![Platforms](https://img.shields.io/badge/platform-Windows%20%7C%20macOS-0ea5e9)](#download)
[![License](https://img.shields.io/badge/license-MIT-64748b)](LICENSE)

[**Download**](https://github.com/PowerInterviewAI/client-app/releases/latest) ·
[Website](https://www.powerinterviewai.com) ·
[Docs](https://www.powerinterviewai.com/docs) ·
[Discord](https://discord.gg/TJJp5azK7Z)

<br />

<a href="https://www.powerinterviewai.com/media/demos/tour.mp4"><img src="docs/images/tour-cover.webp" alt="Watch the 90-second tour of Power Interview AI: mock interview before, live help during" width="860" /></a>

<sub>▶ Click to watch the 90-second tour. Real app with sample data; the people are fictional.</sub>

</div>

---

## Contents

- [Two modes, one app](#two-modes-one-app)
- [Features](#features)
- [Download](#download)
- [Quick start](#quick-start)
- [Pricing](#pricing)
- [Privacy](#privacy)
- [For developers](#for-developers)
- [Support](#support)

## Two modes, one app

<table>
  <tr>
    <th width="50%">Before: mock interview</th>
    <th width="50%">During: live assistant</th>
  </tr>
  <tr>
    <td><img src="docs/images/mock-session.png" alt="A mock interview in progress" /></td>
    <td><img src="docs/images/live-interview.jpg" alt="The live assistant during a call" /></td>
  </tr>
  <tr>
    <td valign="top">
      <ul>
        <li>An AI interviewer asks questions out loud, built from your CV and the job</li>
        <li>Follow-up questions, just like a real interviewer</li>
        <li>A scored report with a stronger answer for every question</li>
      </ul>
    </td>
    <td valign="top">
      <ul>
        <li>Live transcript of you and the interviewer</li>
        <li>Suggestions appear as soon as a question is asked</li>
        <li>Screenshot a coding problem and get a worked solution</li>
      </ul>
    </td>
  </tr>
</table>

## Features

### Live suggestions

Power Interview listens to both sides of the call and answers the interviewer's questions as they are asked, tailored to your CV and the job description.

- **Hint-only mode** (default): a short headline plus keyword bullets you can glance at and say in your own words
- **Full-sentence mode**: a complete answer, when you want more to lean on
- **Two-channel transcription**: the interviewer (system audio) and you (microphone) are transcribed separately and in real time
- Small talk and fillers are skipped, so only real questions produce a suggestion
- Change microphone mid-interview without interrupting the transcript

### Coding and screenshot help

<img src="docs/images/coding-help.webp" alt="A coding suggestion: approach, syntax-highlighted solution, complexity and what to say out loud" width="760" />

Capture up to four screenshots of a problem and get the approach, syntax-highlighted code, complexity, and what to say out loud.

> Use live help only in interviews and assessments that allow AI tools.

### Mock interviews with a scored report

<img src="docs/images/mock-report.png" alt="A mock interview report: overall score, strengths, gaps, and a per-question breakdown" width="760" />

- Choose seniority (junior to staff), difficulty, and 3, 5, 8 or 12 questions
- The interviewer speaks its questions and can follow up twice on each one
- The report gives an overall score, strengths, gaps, and per-question feedback with a stronger answer
- Export the report as **DOCX** or **Markdown**; live interviews can be exported the same way

### 97 interview languages

<img src="docs/images/language-menu.png" alt="The searchable interview language menu on the control bar" width="760" />

Transcription, suggestions and reports follow the interview language, which you can switch mid-call. The app itself is available in English, German, Spanish, French, Portuguese, Russian, Japanese, Korean and Simplified Chinese, set separately from the interview language.

### Guided setup

<img src="docs/images/first-run-setup.png" alt="Step 1 of the first-run setup wizard: choosing the app language" width="760" />

A short wizard on first launch covers everything your first interview needs: app language, CV, job context, microphone (with a live test) and suggestion style. Your CV and job context are saved to your account, so they follow you to any device.

### A window that stays out of the way

- The window is hidden from screen capture by default. Turn on **Allow screen capture** in Configuration to show it in screen shares and recordings. The app warns you before a live interview and shows a badge whenever the window can be captured.
- **Stealth mode** removes the taskbar button (Windows) or Dock icon (macOS), keeps the window on top and makes it click-through.
- No desktop shortcut is created. Lost the window? Launch the app again and the running copy brings itself back.

> Hiding is best effort. On macOS, apps built on ScreenCaptureKit (newer recorders and some meeting apps) can still capture the window.

## Download

| Platform | Requirements | Download |
| --- | --- | --- |
| **Windows** | Windows 10 or 11, x64 | [Installer (.exe)](https://github.com/PowerInterviewAI/client-app/releases/latest) |
| **macOS** | macOS 14.4 or later, Apple Silicon or Intel | [Disk image (.dmg)](https://github.com/PowerInterviewAI/client-app/releases/latest) |

The app checks for updates and installs them for you.

<details>
<summary><b>Windows says "Windows protected your PC"</b></summary>
<br />

The Windows installer is not code-signed yet, so SmartScreen warns about it. Click **More info**, then **Run anyway**.
</details>

<details>
<summary><b>macOS says the app is damaged</b></summary>
<br />

Releases from v1.9.5 are signed and notarized by Apple and open normally. Releases up to v1.9.4 were not; for those, run:

```bash
xattr -cr "/Applications/Power Interview AI.app"
```

macOS also asks for microphone and screen-recording permission on first use. See [Installation](https://www.powerinterviewai.com/docs/installation) for a walkthrough.
</details>

## Quick start

1. **Install and sign up.** New accounts start with a free hour.
2. **Run the setup wizard.** Add your CV and the job description, then test your microphone.
3. **Wear headphones.** On speakers your microphone picks up the interviewer too, and suggestions for their questions can be suppressed.
4. **Practise or go live.** Start a mock interview from the home screen, or press **Start** when your real interview begins.

Full guides: [Mock interview](https://www.powerinterviewai.com/docs/mock-interview) · [Live interview](https://www.powerinterviewai.com/docs/live-interview) · [Best practices](https://www.powerinterviewai.com/docs/best-practices) · [Troubleshooting](https://www.powerinterviewai.com/docs/troubleshooting)

## Pricing

| Plan | Price | Includes |
| --- | --- | --- |
| Free | $0 | One free hour of live and mock interviews on the free model |
| Monthly | $25 | Unlimited live and mock interviews on the SOTA model for 1 month |
| Quarterly | $60 | The same, for 3 months |
| Annual | $180 | The same, for 12 months |

Every pass is prepaid and never auto-renews. See [pricing](https://www.powerinterviewai.com/pricing) for details.

## Privacy

- **Transcripts are never stored.** Interview audio is relayed to the speech provider for live transcription and is not kept. Transcripts live in memory for the session only, and the app offers to save them before anything would discard them.
- **Your interview profile is stored on your account.** Name, CV and job context sync across your devices, and you can change or clear them at any time.
- **Device settings stay on the device.** Audio device, window position and similar preferences are local only, in your OS user-data folder.
- **Only what a request needs is sent**, over HTTPS and secure WebSockets.
- **No data mining.** Personal data is never sold or shared.

## For developers

<details>
<summary><b>Build from source, architecture and tech stack</b></summary>

### Prerequisites

- Node.js 22.15 or later
- pnpm (the repo pins `pnpm@11.1.3` via `packageManager`)

### Run locally

```bash
git clone https://github.com/PowerInterviewAI/client-app
cd client-app
pnpm install
pnpm start
```

### Checks

```bash
pnpm lint          # ESLint
pnpm build         # tsc + vite build (renderer)
pnpm test:main     # main-process checks
```

CI runs the same checks on every pull request to `main`.

### Architecture

An Electron desktop client talks to the Power Interview backend over REST and WebSocket.

- **Main process** (`src/main/`): services for transcription, suggestions, auth and window control; all network calls happen here
- **Renderer** (`src/renderer/`): React UI that talks to main only through a typed IPC bridge
- **Backend**: FastAPI (Python 3.12), MongoDB and Redis, providing the LLM, speech and auth services

| Layer | Stack |
| --- | --- |
| Desktop | Electron, React 19, TypeScript, Vite |
| UI | Tailwind CSS, shadcn/ui |
| State | Zustand, TanStack Query |

### Project structure

```
client-app/
├── src/
│   ├── main/       Electron main process
│   └── renderer/   React renderer
├── test/           Main-process checks (pnpm test:main)
├── public/         Static assets
├── build/          Icons, entitlements and installer scripts
└── docs/           Notes and README images
```

### Release signing

macOS release builds are signed with a Developer ID Application certificate and notarized. The release workflow needs the `CSC_LINK`, `CSC_KEY_PASSWORD`, `APPLE_API_KEY_P8`, `APPLE_API_KEY_ID`, `APPLE_API_ISSUER` and `APPLE_TEAM_ID` repository secrets; `mac.forceCodeSigning` fails the build if the certificate is missing.

</details>

## Support

- **Email**: [team@vectorleappulse.xyz](mailto:team@vectorleappulse.xyz)
- **Community**: [Discord](https://discord.gg/TJJp5azK7Z) · [Telegram](https://t.me/power_interview_ai) · [X](https://x.com/power_interview)
- **Bugs and feature requests**: [GitHub Issues](https://github.com/PowerInterviewAI/client-app/issues)

Pull requests are welcome. Please run the checks above before opening one.

## License

[MIT](LICENSE)
