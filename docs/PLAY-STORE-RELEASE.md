# Google Play release guide

Everything needed to publish the Sunju Android app, except the Play developer account itself.

## 1. Upload key (already generated)

- Keystore: `C:\Dream project\editable\sunju-upload.jks` (outside the repo), alias `sunju-upload`.
- Passwords: `C:\Dream project\editable\sunju-upload-keystore-KEEP-SAFE.txt`.
- `android/keystore.properties` (git-ignored) points the local build at it.
- **Back up both files somewhere offline** (password manager + USB). If the upload key is lost, a new one
  has to be requested from Play support. Use **Play App Signing** (the default) so Google holds the real
  app-signing key and this file is only the *upload* key.

## 2. Building

Local (from `Project-X-UI`):

```bash
VITE_API_BASE_URL=https://<backend> VITE_WS_BASE_URL=https://<backend> npm run build
npx cap sync android
cd android
./gradlew bundleRelease -PversionCode=<N> -PversionName=1.0.0   # -> app/build/outputs/bundle/release/app-release.aab
./gradlew assembleRelease -PversionCode=<N>                     # signed APK for sideloading/testing
```

`versionCode` must go up on every upload. CI (`.github/workflows/android.yml`) uses the run number.

CI signing: add these repository secrets, then every push to `main` produces a signed `.aab`:

| Secret | Value |
|---|---|
| `SUNJU_UPLOAD_KEYSTORE_BASE64` | `base64 -w0 sunju-upload.jks` |
| `SUNJU_UPLOAD_STORE_PASSWORD` | store password |
| `SUNJU_UPLOAD_KEY_ALIAS` | `sunju-upload` |
| `SUNJU_UPLOAD_KEY_PASSWORD` | key password |
| `SUNJU_GOOGLE_SERVICES_JSON` | (optional) Firebase `google-services.json` contents, for push |

Repository variables: `SUNJU_API_BASE_URL`, `SUNJU_WS_BASE_URL`, optional `SUNJU_SENTRY_DSN`, `SUNJU_ENABLE_PUSH`.

## 3. Before the first upload

- [ ] Backend CORS allows `https://localhost` (the Capacitor WebView origin) - production currently rejects it.
- [ ] Backend redeployed with the security fixes (token revocation, password rule, HSTS).
- [ ] A real domain instead of `sslip.io` is strongly recommended; the API URL is baked into the build.
- [ ] Set `VITE_PRIVACY_CONTACT_EMAIL` for the web build so the privacy page shows a grievance-officer email.
- [ ] Push: create a Firebase project, add `google-services.json`, set backend Firebase credentials, build with `VITE_ENABLE_PUSH=true`.
- [ ] Map tiles: move off the public OpenStreetMap tile server (its usage policy forbids heavy app use) to a provider with a key.

## 4. Play Console answers

**App content → Privacy policy:** `https://<website>/privacy`

**Target audience:** the app is used by *adults* (parents, drivers, school staff) about children. Choose
18+ target age groups; do **not** opt into the Families programme (children do not use the app).

**Ads:** No ads.

**Account deletion** (required because users create accounts): URL `https://<website>/privacy#deletion`.
Deletion is requested via Grievances in the app or the contact email and completed within 30 days.

**Foreground service permission (location)** - declaration for `FOREGROUND_SERVICE_LOCATION`:

> The driver app shares the school bus's live location with parents and the school while the driver
> runs a trip. The driver starts sharing by starting a trip; a persistent notification is shown the
> whole time; sharing stops when the trip ends. Parents use this to see where their child's bus is and
> get pickup/drop alerts. It must keep working when the driver switches apps or locks the screen
> during the trip.

Play asks for a short video: record starting a trip as the demo driver, the notification appearing,
locking the phone, and the parent's live map still moving.

The app does **not** request `ACCESS_BACKGROUND_LOCATION`; location is collected by a foreground
service only, so the separate background-location declaration should not be needed.

**Data safety form:**

| Data type | Collected | Shared | Purpose | Optional? |
|---|---|---|---|---|
| Name, email, phone | Yes | With the user's school | Account management, app functionality | Required |
| Precise location (drivers only) | Yes | With linked parents and the school | App functionality | Required for drivers |
| Payment info | Handled by Razorpay, not stored by Sunju | Razorpay | Purchases | Optional |
| Purchase history | Yes | No | App functionality | Optional |
| Other personal info (child's DOB, class, blood group, emergency contact) | Yes | With the school | App functionality | Required |
| Crash logs / diagnostics | Only if Sentry is enabled | No | Analytics (crash) | - |
| Device ID (push token) | Yes | Firebase | App functionality | - |

- Data is encrypted in transit: **Yes**.
- Users can request deletion: **Yes**.

**Content rating:** questionnaire → utility/productivity, no violence or user-generated public content.

## 5. Store listing assets still needed

- App icon 512×512 (export from `assets/icon-only.png`).
- Feature graphic 1024×500.
- At least 2 phone screenshots (parent live map, driver trip, school dashboard).
- Short description (80 chars) and full description, in English and Hindi.

## 6. iOS (deferred)

Needs a Mac or a cloud Mac build service and an Apple Developer account. The Capacitor project builds
for iOS with `npx cap add ios` once that's available; the native-shell code already handles both platforms.
