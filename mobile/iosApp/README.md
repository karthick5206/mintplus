# iOS host app — setup on a Mac

This directory has the Swift source for the iOS host (`iOSApp.swift`, `ContentView.swift`,
`Info.plist`) but **not** an `.xcodeproj`. Hand-authoring an Xcode project file without Xcode
itself to verify it is a good way to hand you a project that silently fails to open, so instead:
create the real project in Xcode (a few minutes) and drop these files in. This whole `mobile/`
tree cannot be built or linked on Windows — `iosArm64`/`iosSimulatorArm64` *compile* here (verified
via `./gradlew build`), but the actual framework *link* step is skipped on non-Mac hosts, which is
a hard Apple toolchain requirement, not a bug in this setup.

## Steps

1. **Create the Xcode project.** In Xcode: File → New → Project → iOS → App. Name it `iosApp`,
   interface: SwiftUI, save it *inside* this `mobile/iosApp/` directory (so it sits next to this
   README). Set the bundle identifier to `com.mintplus` to match `composeApp`'s Android
   `applicationId`.
2. **Replace the generated files.** Delete Xcode's default `iosApp.swift`/`ContentView.swift` and
   add the three files already in `mobile/iosApp/iosApp/` (`iOSApp.swift`, `ContentView.swift`,
   `Info.plist`) to the project instead — drag them into the Xcode project navigator, "Copy items
   if needed" unchecked since they already live in the right place.
3. **Link the Kotlin framework.** `composeApp/build.gradle.kts` already declares the framework
   export (`baseName = "ComposeApp"`, static framework, for `iosArm64` + `iosSimulatorArm64`) and
   `composeApp`'s `iosMain` already exposes `MainViewController()` — that's the function
   `ContentView.swift` calls. To make Xcode build that framework automatically before compiling
   Swift, add a **Run Script build phase** (Target → Build Phases → + → New Run Script Phase),
   dragged to run *before* "Compile Sources", with:
   ```sh
   cd "$SRCROOT/.."
   ./gradlew :composeApp:embedAndSignAppleFrameworkForXcode
   ```
   This is Kotlin Multiplatform's standard Gradle task for embedding a Compose Multiplatform
   framework into an Xcode build — it reads `CONFIGURATION`/`SDK_NAME`/`ARCHS` from the Xcode
   build environment automatically. If this exact task name has changed in a newer Kotlin
   Multiplatform Gradle plugin version, `./gradlew :composeApp:tasks --group="build"` will show
   the current one.
4. **Point Xcode at the framework's search path.** Build Settings → Framework Search Paths, add:
   `$(SRCROOT)/../composeApp/build/xcode-frameworks/$(CONFIGURATION)/$(SDK_NAME)` (the directory
   the embed task above populates).
5. **Build and run** on a simulator or device from Xcode.

## What's already done vs. what's Mac-only

Done and verified from this repo (no Mac needed):
- `iosArm64`/`iosSimulatorArm64` targets compile cleanly in both `shared` and `composeApp`
  (`./gradlew build`).
- All shared business logic (networking, cache, ViewModels) and all Compose UI screens are
  target-agnostic — nothing Android-specific leaked into `commonMain`.
- Platform seams needing real iOS behavior (`PaymentLauncher`, share sheet, URL opener, SQLDelight
  driver, Settings/session storage) have `iosMain` actuals already written using real UIKit/
  Foundation APIs, not stubs — see `shared/src/iosMain` and `composeApp/src/iosMain`.

Needs a Mac:
- Actually creating the `.xcodeproj` (step 1 above).
- Linking the framework and running on a simulator/device — this is where real bugs will surface,
  since none of this iOS-specific code has been exercised at runtime.
- Real Cashfree iOS SDK integration (`PaymentLauncher`'s iOS actual is currently mocked, matching
  the backend's mock gateway — same as Android).
