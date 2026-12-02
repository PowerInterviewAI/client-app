<a id="readme-top"></a>

<div align="center">

<img src="public/logo.png" alt="Power Interview AI logo" width="88" height="88" />

# Power Interview AI

**Practise before the interview. Get help during it.**

Realistic mock interviews with a scored report, and live AI suggestions during the real call.<br />
A desktop app for Windows and macOS, in 97 interview languages.

[![Latest release](https://img.shields.io/github/v/release/PowerInterviewAI/client-app?label=release&color=f97316&sort=semver&cacheSeconds=3600)](https://github.com/PowerInterviewAI/client-app/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/PowerInterviewAI/client-app/total?color=22c55e&cacheSeconds=3600)](https://github.com/PowerInterviewAI/client-app/releases)
[![Platforms](https://img.shields.io/badge/platform-Windows%20%7C%20macOS-0ea5e9)](#download)
[![License](https://img.shields.io/badge/license-MIT-64748b)](LICENSE)
[![Discord](https://img.shields.io/badge/chat-Discord-5865f2?logo=discord&logoColor=white)](https://discord.gg/TJJp5azK7Z)

[**Download**](#download) · [Website](https://www.powerinterviewai.com) · [Documentation](https://www.powerinterviewai.com/docs) · [Pricing](#pricing) · [Report a bug](https://github.com/PowerInterviewAI/client-app/issues)

<br />

<a href="https://www.powerinterviewai.com/media/demos/tour.mp4" title="Watch the 90-second tour"><img src="docs/images/tour-cover.webp" alt="Watch the 90-second tour of Power Interview AI" width="820" /></a>

<sub>Real app with sample data. The people in the video are fictional.</sub>

</div>

## Highlights

- **Mock interviews that talk back**: a spoken AI interviewer, follow-up questions and a scored report with a stronger answer for every question
- **Live suggestions during the call**: hints appear as soon as the interviewer finishes a question, tailored to your CV and the job
- **Coding help from a screenshot**: approach, syntax-highlighted solution and complexity in seconds
- **97 interview languages**, switchable mid-call, and an interface in 9 languages
- **Private by design**: transcripts are never stored, and the window is hidden from screen capture by default

## Features

### Before the interview: mock interview

<table>
  <tr>
    <td width="50%"><img src="docs/images/mock-session.png" alt="A mock interview in progress, with the interviewer's questions and the candidate's answers" /></td>
    <td width="50%"><img src="docs/images/mock-report.png" alt="The mock interview report: overall score, strengths and gaps" /></td>
  </tr>
  <tr>
    <td align="center"><sub>The interviewer asks out loud and follows up</sub></td>
    <td align="center"><sub>A scored report when you finish</sub></td>
  </tr>
</table>

- Pick seniority (junior to staff), difficulty, and 3, 5, 8 or 12 questions. Questions come from your CV and the job description.
- The interviewer speaks each question and can follow up twice, like a real one.
- The report gives an overall score, strengths, gaps and per-question feedback with a stronger answer. Export it as **DOCX** or **Markdown**.

### During the interview: live assistant

<img src="docs/images/live-interview.jpg" alt="The live assistant: a hint-only suggestion above the two-speaker transcript" width="820" />

- **Real-time transcription** of both sides: the interviewer from system audio, you from your microphone.
- **Live suggestions** as soon as a question is asked. Small talk and fillers are skipped.
- **Hint-only mode** (default) gives a headline and keywords to say in your own words. **Full-sentence mode** gives a complete answer.
- Change the microphone or interview language mid-call. Export the transcript and suggestions when you finish.

### Coding and screenshot help

<img src="docs/images/coding-help.webp" alt="A coding suggestion: approach, syntax-highlighted solution, complexity and what to say out loud" width="820" />

Capture up to four screenshots of a problem and get the approach, the code, its complexity and what to say out loud.

> [!IMPORTANT]
> Use live help only in interviews and assessments that allow AI tools.

### Languages and setup

<table>
  <tr>
    <td width="50%"><img src="docs/images/language-menu.png" alt="The searchable interview language menu" /></td>
    <td width="50%"><img src="docs/images/first-run-setup.png" alt="The first-run setup wizard" /></td>
  </tr>
  <tr>
    <td valign="top"><b>97 interview languages.</b> Transcription, suggestions and reports follow the interview language. The interface is available separately in English, German, Spanish, French, Portuguese, Russian, Japanese, Korean and Simplified Chinese.</td>
    <td valign="top"><b>Guided setup.</b> A short wizard covers app language, CV, job context, microphone (with a live test) and suggestion style. Your profile syncs to your account across devices.</td>
  </tr>
</table>

### Screen sharing

- The window is **hidden from screen capture by default**. Turn on **Allow screen capture** in Configuration to show it. The app warns you before a live interview and shows a badge whenever the window can be captured.
- **Stealth mode** removes the taskbar button or Dock icon, keeps the window on top and makes it click-through.
- Lost the window? Launch the app again and the running copy brings itself back.

> [!NOTE]
> Hiding from capture is best effort. On macOS, apps built on ScreenCaptureKit (newer recorders and some meeting apps) can still capture the window.

## Download

| Platform | Requirements | |
| --- | --- | --- |
| **Windows** | Windows 10 or 11, x64 | [Download installer (.exe)](https://github.com/PowerInterviewAI/client-app/releases/latest) |
| **macOS** | macOS 14.4 or later, Apple Silicon or Intel | [Download disk image (.dmg)](https://github.com/PowerInterviewAI/client-app/releases/latest) |

The app updates itself. See the [installation guide](https://www.powerinterviewai.com/docs/installation) for a walkthrough.

<details>
<summary><b>Windows: "Windows protected your PC"</b></summary>
<br />

The installer is not code-signed yet, so SmartScreen warns about it. Click **More info**, then **Run anyway**.
</details>

<details>
<summary><b>macOS: "app is damaged" or permission prompts</b></summary>
<br />

Releases from v1.9.5 are signed and notarized by Apple and open normally. For older releases, run:

```bash
xattr -cr "/Applications/Power Interview AI.app"
```

On first use, macOS asks for microphone and screen-recording permission. Both are needed to hear the call.
</details>

## Quick start

1. **Install and sign up.** New accounts start with a free hour.
2. **Run the setup wizard.** Add your CV and the job description, and test your microphone.
3. **Wear headphones.** On speakers, your microphone hears the interviewer too, and suggestions for their questions can be suppressed.
4. **Practise or go live.** Start a mock interview from the home screen, or press **Start** when your real interview begins.

> [!TIP]
> Read the [mock interview](https://www.powerinterviewai.com/docs/mock-interview), [live interview](https://www.powerinterviewai.com/docs/live-interview) and [best practices](https://www.powerinterviewai.com/docs/best-practices) guides before your first real interview.

## Pricing

| Plan | Price | Includes |
| --- | --- | --- |
| Free | $0 | One free hour of live and mock interviews on the free model |
| Monthly | $25 | Unlimited live and mock interviews on the SOTA model for 1 month |
| Quarterly | $60 | The same, for 3 months |
| Annual | $180 | The same, for 12 months |

Every pass is prepaid and never auto-renews. See [powerinterviewai.com/pricing](https://www.powerinterviewai.com/pricing).

## Privacy

- **Transcripts are never stored.** Audio is relayed to the speech provider for live transcription and not kept. Transcripts live in memory for the session only, and the app offers to save them before anything would discard them.
- **Your interview profile lives on your account.** Name, CV and job context sync across your devices, and you can change or clear them at any time.
- **Device settings stay on the device.** Audio device, window position and similar preferences are stored locally.
- **Only what a request needs is sent**, over HTTPS and secure WebSockets.
- **No data mining.** Personal data is never sold or shared.

## Development

**Prerequisites:** Node.js 22.15 or later, and pnpm (the repo pins `pnpm@11.1.3` via `packageManager`).

```bash
git clone https://github.com/PowerInterviewAI/client-app
cd client-app
pnpm install
pnpm start         # run the app in development

pnpm lint          # ESLint
pnpm build         # type-check and build the renderer
pnpm test:main     # main-process tests
```

<details>
<summary><b>Architecture and tech stack</b></summary>
<br />

An Electron desktop client talks to the Power Interview backend over REST and WebSocket.

- **Main process** (`src/main/`): transcription, suggestions, auth and window control. All network calls happen here.
- **Renderer** (`src/renderer/`): the React UI, which talks to main only through a typed IPC bridge.
- **Backend**: FastAPI (Python 3.12), MongoDB and Redis, providing the LLM, speech and auth services.

| Layer | Stack |
| --- | --- |
| Desktop | Electron, React 19, TypeScript, Vite |
| UI | Tailwind CSS, shadcn/ui |
| State | Zustand, TanStack Query |

```
client-app/
├── src/
│   ├── main/       Electron main process
│   └── renderer/   React renderer
├── test/           Main-process tests
├── public/         Static assets
├── build/          Icons, entitlements and installer scripts
└── docs/           Notes and README images
```

</details>

<details>
<summary><b>Release signing</b></summary>
<br />

macOS builds are signed with a Developer ID Application certificate and notarized. The release workflow needs the `CSC_LINK`, `CSC_KEY_PASSWORD`, `APPLE_API_KEY_P8`, `APPLE_API_KEY_ID`, `APPLE_API_ISSUER` and `APPLE_TEAM_ID` repository secrets, and `mac.forceCodeSigning` fails the build if the certificate is missing. Releases are published manually through the `release.yml` workflow.

</details>

## Contributing

Bug reports, feature requests and pull requests are welcome.

1. Open an [issue](https://github.com/PowerInterviewAI/client-app/issues) to report a bug or discuss a change.
2. Fork the repo and create a branch from `main`.
3. Run `pnpm lint`, `pnpm build` and `pnpm test:main` before opening a pull request. CI runs the same checks.

## Support

- **Email**: [team@vectorleappulse.xyz](mailto:team@vectorleappulse.xyz)
- **Community**: [Discord](https://discord.gg/TJJp5azK7Z) · [Telegram](https://t.me/power_interview_ai) · [X](https://x.com/power_interview)
- **Help center**: [Troubleshooting guide](https://www.powerinterviewai.com/docs/troubleshooting)

## License

Distributed under the [MIT License](LICENSE).

<div align="right"><a href="#readme-top">Back to top ↑</a></div>
