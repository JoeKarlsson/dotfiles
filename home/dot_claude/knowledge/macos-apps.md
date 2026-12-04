---
type: Rule
title: "Native macOS apps: what makes one feel at home on a Mac"
description: "Read before designing, building or reviewing the UI of a native Mac app (SwiftUI or AppKit: Screencast Director, Followspot): menu bar order and why every command lives there, standard and custom keyboard shortcuts, windows (resizable, minimum sizes, title, nothing critical in a bottom bar), toolbars, sidebars, the Settings window, panels, popovers, sheets and alerts, Liquid Glass only in the control layer, semantic colors that survive dark mode and Increase Contrast, SF Pro text styles and SF Symbols, 28pt controls, Full Keyboard Access and VoiceOver, touch on touch-display Macs, the Mac version of the generated look, and how to capture and check a running app's window without taking focus"
tags: [design, macos, swiftui, appkit, native, ux, accessibility]
sources: [{resource: "Apple Human Interface Guidelines, fetched 2026-12-04: Designing for macOS (rev. 2026-10-28), The menu bar, Keyboards, Windows, Toolbars (rev. 2025-12-16), Sidebars (rev. 2026-06-08), Settings, Materials, Color (rev. 2025-12-16), Dark Mode, Typography (rev. 2025-12-16), Accessibility, SF Symbols, Panels, Popovers, Alerts, Sheets, Motion"}, {resource: "erkamyaman/unslop-anything reference/ios.md (MIT, Copyright (c) 2026 Erkam Yaman), adapted from iPhone to Mac; adopted by Joe 2026-12-04"}]
generated: {by: claude-code, at: "2026-12-04T12:00:00-06:00"}
stale_after: "2027-06-15T00:00:00-05:00"
---

# Native macOS apps

The question for every window: would someone who has used a Mac for ten years trust this app, or stop at a control that is almost right? A Mac user expects the menu bar to hold every command, the standard shortcuts to work, windows to resize, and the app to look right in dark mode and with Increase Contrast on. A Mac app that ignores these feels like a web page in a window, however good it looks.

Re-fetch the HIG pages named in `sources` when this concept goes stale (WWDC each June changes them): `curl -sSfL https://developer.apple.com/tutorials/data/design/human-interface-guidelines/<page>.json` returns the page as JSON.

## Menu bar

- **Every command is in the menu bar,** including the ones in a toolbar, a context menu or a button. People look there first to learn what an app does, and it's where shortcuts are discovered.
- **Standard menus in the standard order:** app menu, File, Edit, Format, View, app-specific menus, Window, Help. Drop File only when the app handles no files, Format only when there's no formatted text. Keep View even if it only holds Enter Full Screen, and Window even with one window (Minimize and Zoom must be reachable by keyboard).
- **App menu:** About (short name, no version number), a separator, Settings… (⌘,), then Hide, Hide Others, Show All, Quit.
- **Disable, don't hide.** An item that can't act right now stays visible and greyed out.
- **Show/hide items say the current action:** "Hide Sidebar" while it's showing.
- **An ellipsis** on any item that needs more input before it acts (Export As…).
- **App-specific menus** sit between View and Window, ordered by the app's own hierarchy, one-word titles.
- **A menu bar extra** (an icon on the right of the menu bar) opens a menu, not a popover, and the user turns it on in Settings; the app never relies on it being visible.

## Keyboard

- **The standard shortcuts work and mean what they always mean:** ⌘N, ⌘O, ⌘S, ⌘W, ⌘Q, ⌘Z/⇧⌘Z, ⌘X/C/V, ⌘A, ⌘F, ⌘G, ⌘, for Settings, ⌘M, ⌘H, ⌃⌘F for full screen, Esc to cancel. Never reuse one for something else.
- **Custom shortcuts only for the most frequent commands,** with ⌘ as the main modifier, ⇧ for a related variant, ⌥ sparingly, ⌃ avoided. Don't build a new shortcut by adding a modifier to an unrelated one.
- **Full Keyboard Access:** with it on, Tab reaches every control, the focus ring is visible, Return triggers the default button and Esc the cancel button.

## Windows

- **Resizable,** with a minimum size that keeps the toolbar and content intact and a sensible maximum. Content reflows; no fixed-size window unless it's a panel or Settings.
- **A useful title:** the document or the current view, never just the app name.
- **Use the system window chrome.** No custom title bars or traffic lights; window controls never overlap toolbar items.
- **Nothing critical at the bottom** of a window or a sidebar: people drag windows so the bottom edge is off screen.
- **Main, key and inactive** windows look different through the system's own appearance; custom drawing must not hide which window is active.
- **Use the space.** A Mac has a big display: show more content at fewer levels and with fewer modal steps than a phone would, without cramming.
- **Remember size, position and the last view** between launches.

## Toolbars and sidebars

- **System toolbar,** at the top, integrated with the title bar. Few items, grouped by function: navigation leading, the title, actions trailing. SF Symbols without borders; text-labelled actions kept apart from icons.
- **No vertical toolbars, no pull-down menus in a toolbar,** and less tint and background on toolbar controls (Liquid Glass).
- **Sidebars** for top-level navigation, at most two levels, hideable (View > Hide Sidebar, ⌃⌘S), and icon colors only when the color means something. Let rich content extend under the sidebar.

## Settings, panels, popovers, sheets, alerts

- **Settings** opens from the app menu with ⌘,. A non-customizable toolbar of panes that always shows the active one; the window title names the pane; minimize and zoom dimmed; it reopens on the last pane. Few settings, good defaults, nothing that duplicates a system setting (no in-app light/dark switch).
- **Panels** for inspectors and quick tools beside the main window, with a short title; not listed in the Window menu's document list. HUD-style dark panels only for media apps or when a standard panel would hide the content.
- **Popovers** for a small amount of information or controls tied to what was clicked; one at a time; work is saved when one closes; never for a warning.
- **Sheets** for a task tied to one window (save, export, a short form). They block that window only.
- **Alerts** rarely: not for information, not for undoable actions, never at launch. Title says what happened; buttons are verbs ("Delete Take", not "OK"); a destructive button gets the destructive style and a Cancel beside it; Esc and ⌘. cancel.

## Look

- **Liquid Glass belongs to the control layer** (toolbars, sidebars, floating controls) and never to the content layer. Use it sparingly; color on glass sparingly.
- **Semantic system colors** (`labelColor`, `secondaryLabelColor`, `windowBackgroundColor`, `controlAccentColor`, `separatorColor`, SwiftUI's `.primary`, `.secondary`, `.tint`). Raw RGB breaks in dark mode and Increase Contrast. Custom brand colors go in an asset catalog with light, dark and high-contrast variants, and are used for content, not chrome.
- **Respect the user's accent color.** Buttons, selection and sidebar icons follow it unless the brand truly needs a fixed tint.
- **Never rely on color alone** for state or focus.
- **Type:** SF Pro through the text styles (Body is 13pt; nothing under 10pt), weight and size for hierarchy, avoid light weights. A brand face only for display moments, never for controls.
- **SF Symbols** for interface icons, matched to the text weight; don't mix in a web icon set.
- **Control size:** 28×28pt by default, 20×20pt minimum. On a touch-display Mac, standard controls grow on touch by themselves; custom ones need bigger hit areas without changing their look.

## Motion and feedback

- System transitions; no custom ones that fight the window model. Reduce Motion swaps slides and zooms for fades (`accessibilityReduceMotion`). Reduce Transparency makes glass and blur opaque; check custom materials honor it.
- Feedback near the thing that changed; a long task shows progress and can be cancelled.

## The generated look, Mac edition

The web bans in [web design: banned AI-slop patterns](/web-design-no-ai-slop.md) apply to a Mac app's content too (invented numbers, states that lie, icon tiles on every row, decorative dots, gradients, glows, emoji). The Mac-specific tells:

- A web-style app: a hamburger menu, a hero, a landing-page header, hover-only controls, cards for what should be a `List`, `Table` or `Form`, a custom title bar.
- Commands only reachable through buttons, with an empty or default menu bar.
- Hard-coded colors and font sizes everywhere instead of semantic colors and text styles.
- Settings in a sheet or a custom page instead of the Settings window.
- A centered modal for every task that belongs in a sheet, a popover or an inspector.

## Checking a running app

Build and run the app, then capture its window without taking focus from Joe's typing:

```bash
swift -e 'import CoreGraphics; let ws = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as! [[String: Any]]; for w in ws where (w[kCGWindowLayer as String] as? Int) == 0 { let b = w[kCGWindowBounds as String] as! [String: Any]; print(w[kCGWindowNumber as String]!, w[kCGWindowOwnerName as String]!, b["Width"]!, b["Height"]!) }'
screencapture -x -o -l <window id> <scratch>/window.png
```

- **Light and dark for one app:** Joe's Mac runs in Dark, so a normal launch gives the dark capture. For light, relaunch only the app in the background with `open -g -n <App>.app --args -NSRequiresAquaSystemAppearance YES` (worked on Font Book, 2026-12-04; `-AppleInterfaceStyle Light` did nothing). Never switch the whole Mac's appearance.
- **Test instances get their own settings:** a test or screenshot run that shares the installed app's settings shows Joe's real data (recent projects in the sidebar) and writes into it. Point the app at a throwaway suite named by an absolute path inside the run's temp folder, such as `UserDefaults(suiteName: "$TMP/defaults")`: the plist lands at `$TMP/defaults.plist` and goes away with the folder. A plain suite name leaves an empty plist in `~/Library/Preferences` even after `defaults delete` or `removePersistentDomain`, because cfprefsd writes it back after the delete. Screencast Director's tests had left 384 of these by 2026-12-04. AppKit's window frames and sidebar widths still go to the app's own bundle ID, so pin those with launch arguments (`-ApplePersistenceIgnoreState YES`, `-"NSWindow Frame main" "<frame>"`).
- **Increase Contrast, Reduce Transparency, Reduce Motion** are system-wide settings: don't flip them on Joe's Mac. Read the code for `colorSchemeContrast`, `accessibilityReduceTransparency`, `accessibilityReduceMotion` and asset-catalog high-contrast variants, and list the visual check under Not checked.
- **Menu bar:** read the `Commands` and `CommandGroup` code against the menu list above; every toolbar and button action should appear there.
- **Keyboard:** read every `.keyboardShortcut` against the standard list; list conflicts.
- **VoiceOver:** every icon-only control has an `accessibilityLabel`.
- **Resizing:** read each `Window`/`WindowGroup` for `.defaultSize`, `.frame(minWidth:)` and `.windowResizability`.
- Interactions (clicks, drags, Full Keyboard Access) need focus; ask Joe before driving the app, and say what you checked by reading code instead.
