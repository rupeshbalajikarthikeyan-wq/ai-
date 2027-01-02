DRAGON AI - WEB EDITION  (Low RAM · No install · No background processes)
Created by K. Rupesh Balaji · 24 October 2026

========================================================================
HOW TO OPEN
========================================================================
Double-click "OPEN DRAGON AI.bat" (Windows), or simply double-click
"index.html" — Dragon AI opens straight in your browser (Chrome / Edge /
Brave / Firefox). No Electron, no PowerShell, no hidden floating-ball
process, no installer.

For the best experience use Chrome or Edge (needed for voice input and
browser notifications). Everything is stored in that browser only.

========================================================================
QUICK START
========================================================================
1. Offline features work immediately: Maths Solver (Offline), timers,
   stopwatch, timetable, reminders, notes, study notes, 3D molecules,
   GIF maker, themes, App Lock, chat history.
2. To chat with AI: go to Settings > AI connection, paste an API key
   (Google Gemini / OpenRouter / Groq / Anthropic / etc.), press Save.
   Free Pollinations image generation works without any key.
3. Press Ctrl / Cmd + K to jump to any page, or Ctrl+Shift+D for the
   Dragon Ball Quick Chat drawer (with the original faceted dragon-ball
   icon). Drag the round dragon-ball button to move it anywhere on the
   screen (its position is remembered); click it to open Quick Chat.
   The 🔵 Mini button opens the small Dragon Mini chat window.
4. Settings > Performance & Storage: trim old chats/images or back up
   and restore all your Dragon data as one JSON file.
5. The entry video plays first, then App Lock asks for a password
   (default: dragon). Change it or switch it off in Settings > App Lock;
   the entry video can be toggled in Settings (intro video switch).
6. Some AI services block direct browser calls (CORS). If a provider
   fails with "Could not reach the provider", use Google Gemini or
   OpenRouter, which work directly from the browser.

========================================================================
WHAT WAS FIXED / IMPROVED (vs the Electron and PowerShell ZIPs)
========================================================================
RAM & CPU:
  * Removed Electron entirely (no main process, 4 Chromium windows,
    webRequest CORS interceptor, or background throttling overrides).
    Typically ~150-350 MB less RAM and far less idle CPU.
  * Removed the hidden PowerShell/VBS floating ball (also avoids
    antivirus false positives). Replaced with an in-browser Dragon Ball
    Quick Chat drawer + Dragon Mini chat window (Ctrl+Shift+D / 🔵 Mini).
  * Restored the original faceted dragon-ball icon (favicon, app logo,
    splash and Quick Chat ball) with the accent colour picker working.
    Removed only the unused 806 KB animated sprite sheet.
  * Your entry video plays full-screen BEFORE the App Lock password on
    every launch (skip with Skip / click / Esc). 3D library (Three.js)
    and KaTeX load on demand, never on startup.
  * Timers/stopwatch/3D/chat-widget loops now pause when the tab is
    hidden and redraw only when values change (was 20-60 fps constantly).
  * Object URLs are revoked after use; chat history, learning data and
    image galleries have strict storage caps to stop RAM/storage growth.

INTERFACE v5 — "DRAGON HUD" (redesigned):
  * New sci-fi HUD look: dark glass panels in your theme colour, glowing
    accent highlights, thin corner brackets, icon-only left nav rail
    (expands on hover / focus with labels), sticky top status strip with
    the live Dragon Core status, activity state pill (IDLE / LISTENING /
    THINKING / SPEAKING) and clock.
  * The holographic "Dragon Core" orb — concentric rotating segmented
    rings, tick rings, sweep scan and the original dragon ball in the
    centre — now lives in a Core Dock that is visible on EVERY page:
    centred in the middle of the canvas on desktop (with the workspace
    on the right and a live caption: ready / listening / processing /
    speaking) and a band at the top on tablets and phones. The Home hero has a Command Deck (ask box + chips).
  * The orb reacts to you: it pulses and ripples when you send a
    question, type, use voice or switch pages; rings speed up while
    Dragon is thinking; while Dragon speaks it sends out gentle
    sound-wave ripples, lifts its equaliser with each spoken word and
    glows brighter (no shaking).
  * Dragon Chat fills all the space beside the Core Dock, with the
    composer always in view (desktop, tablet and phone).
  * The floating dragon-ball Quick Chat button can be dragged anywhere
    on screen (mouse or touch); Dragon remembers where you put it and
    keeps it inside the window. Click it to open Quick Chat next to the
    ball. The mini orb in the top bar reacts too.
  * One colour everywhere: the page background, scroll area, orb stage,
    splash screen, lock screen, 3D widgets and chat widgets all follow
    the selected theme + accent colour, so a green/forest (or any)
    theme no longer clashes with a blue orb or blue background.
  * Light and custom themes still work (colours follow your accent).
  * All animations are lightweight CSS transforms, pause automatically
    while the tab is hidden and are switched off for reduced-motion.
  * Lock screen, splash screen and command palette (Ctrl+K) restyled to
    match (line icons for pages, same shortcuts and behaviour).

FEATURES KEPT & POLISHED:
  * All newest features from the Electron app: cross-checked Dragon
    learning, Word newline fix, 6-source molecule lookup, Excel styles
    fix, App Lock, inline chat widgets, offline maths, docs, GIF maker,
    3D Studio with exports, image generation, web search and themes.
  * Cleaner home overview with quick-start hint, command palette,
    Quick Chat, storage meter, backup/restore, and lighter startup splash.

========================================================================
INTERFACE v6 — BIGGER SPHERE, VOICE IN SYNC:
  * The Dragon Core orb is much bigger on every screen and sits in the
    middle of the canvas on desktop, with the workspace and Dragon Chat
    on the right side (about half the screen height, up to 600 px). On
    tablets and phones it is a wide sphere above the chat. The live
    caption under (or beside) the sphere shows what Dragon is saying
    while it speaks, so the sphere itself reads as the one telling the
    answer.
  * Voice and visuals are now truly in sync. A new voice engine
    (voice.js) reports the real speech events from the browser and the
    HUD follows them: LISTENING while the mic is live, THINKING while
    the request is running, SPEAKING only while the voice is really
    sounding, and IDLE the moment the last word ends. The equaliser
    bars, core glow and spoken caption move word-by-word with the
    voice (with a paced fallback for voices that report no word
    timings). No more guessing with fixed timers.
  * Shaking removed: no vibrating sphere, icon or quick ball any more —
    only a soft, slow breathing pulse while Dragon speaks.
  * The draggable quick-chat ball now starts at the bottom-left on
    desktop so it never covers the chat composer (still drags anywhere).
  * Read-aloud is far more reliable on laptops: voices are waited for
    and loaded late, long replies are split into short pieces, a
    failed or silent start retries automatically without a named voice,
    the speech engine is unlocked on the first click / key press, the
    "stuck paused" browser bug is cleared, and a missing "end" event is
    recovered after a short silence. Turning the speaker button on
    confirms aloud ("Voice replies are on."); turning it off stops the
    voice at once. Alarms also use the same engine.

========================================================================
PRIVACY
========================================================================
Your API keys and notes stay in this browser's localStorage. AI requests
go directly from your browser to the provider you choose. Use "Back up my
data" before clearing browser data or switching browsers.
