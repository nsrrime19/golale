# نسخه نصبی ویندوز و اندروید

## وضعیت دقیق

پوسته Tauri 2، آیکن اختصاصی، migration اولیه SQLite، سازگارساز ذخیره‌سازی و انتخاب فایل و گردش‌کار ساخت اضافه شده‌اند. **نصب‌کننده EXE ویندوز و APK آزمایشی ARM64 در GitHub Actions با موفقیت ساخته و بارگذاری شدند؛ هنوز روی دستگاه واقعی آزمایش نشده‌اند.** نصب ابزارهای بومی در sandbox محلی به‌دلیل محدودیت شبکه انجام نشد؛ محیط‌های مستقل Actions با پیش‌نیازهای لازم ساخت را انجام می‌دهند.

ساخت TypeScript، آزمون‌های مدل/ذخیره‌سازی و migration در SQLite واقعی محلی اجرا می‌شوند. عبور این آزمون‌ها جای کامپایل Rust، آزمون مجوز فایل اندروید یا تست نصب و ارتقای ویندوز را نمی‌گیرد.

## رفتار نسخه نصبی

- ویندوز: نصب‌کننده NSIS نوع per-user بدون نیاز معمول به دسترسی مدیر، نام بسته Golale و شناسه ثابت `com.golale.academy`؛ رابط داخل برنامه فارسی است، زبان نصب‌کننده فعلاً انگلیسی است.
- اندروید: میزبان Gradle با `tauri android init` تولید می‌شود؛ پروژه تولیدی و ابزارهای حجیم وارد Git نمی‌شوند.
- شروع نصب تازه با دیتابیس خالی، نه داده نمایشی. نسخه وب برای پیش‌نمایش همچنان داده نمونه دارد.
- یک snapshot نسخه‌بندی‌شده و اعتبارسنجی‌شده از داده‌ها در SQLite خصوصی برنامه ذخیره می‌شود؛ جدول‌های نرمال دامنه هنوز پیاده نشده‌اند؛ همگام‌سازی فعلی به صورت snapshot با کنترل revision است. نوشتن snapshot با یک UPSERT اتمی و پارامترگذاری‌شده انجام می‌شود.
- خطای بازکردن داده موجب جایگزینی با اطلاعات خالی نمی‌شود؛ صفحه خطا و تلاش مجدد نمایش داده می‌شود.
- پشتیبان JSON و اکسل در نسخه بومی با dialog سیستم و دسترسی به فایل انتخاب‌شده کار می‌کنند؛ در اندروید باید روی دستگاه و document providerهای مختلف آزمایش شوند.
- انتقال بین دستگاه‌ها با حساب آنلاین تأییدشده و کنترل تعارض پیاده شده؛ اولین اتصال نیاز به انتخاب نسخه دارد. حساب مالک هنوز باید ساخته و تأیید شود؛ [راهنما](CLOUD.md). انتقال دستی با فایل نیز باقی است.
- SQLite و فایل‌های پشتیبان رمزگذاری نشده‌اند. قفل PIN، پرداخت آنلاین و آپدیت درون برنامه‌ای فعال نیستند؛ ورود Supabase و همگام‌سازی به تأیید مالک وابسته است. برای استفاده آزمایشی است، نه نگهداری اطلاعات واقعی حساس.
- چاپ رسید هنوز از `window.print` استفاده می‌کند؛ چاپ در پوسته بومی خصوصاً اندروید تأیید نشده است.

## ساخت ویندوز در ویندوز

Node.js 22، Rust stable (حداقل 1.92)، Visual Studio Build Tools با Desktop development with C++ و WebView2 لازم است.

```sh
npm ci
npm test
npm run desktop:dev
npm run desktop:build -- --ci
```

خروجی: `src-tauri/target/release/bundle/nsis/*.exe`. بسته فعلی بدون امضای ناشر است؛ ممکن است SmartScreen هشدار بدهد. امضای انتشار و updater امن مرحله بعد هستند. نصب‌کننده به WebView2 نیاز دارد و در صورت نبود آن ممکن است دانلود runtime لازم شود؛ بسته کاملاً آفلاین تضمین نشده است.

## ساخت اندروید

Node.js 22، Rust stable، JDK 21، Android SDK با platform 36 و build-tools 36.0.0، NDK 27.2.12479018 و targetهای Rust `aarch64-linux-android` و `armv7-linux-androideabi` لازم است. `JAVA_HOME`، `ANDROID_HOME` و `NDK_HOME` باید درست باشند.

```sh
npm ci
npm run android:init -- --ci
npm run android:build -- --debug --target aarch64 armv7 --ci
```

خروجی: `src-tauri/gen/android/app/build/outputs/apk/`. از نسخهٔ ۰.۲.۵ گردش‌کار یک APK مشترک ARM32 + ARM64 و debug با شناسه دارای پسوند `.debug` می‌سازد و وجود کتابخانهٔ برنامه در هر دو معماری را کنترل می‌کند؛ این خروجی برای شبیه‌ساز x86 نیست. موفقیت ساخت به‌معنای تأیید نصب روی Galaxy A13 نیست؛ خطای دقیق نصب همچنان باید بررسی شود. این APK برای انتشار عمومی نیست. کلید debug در runner موقت ممکن است بین ساخت‌ها عوض شود؛ نصب نسخه جدید ممکن است نیاز به حذف قبلی داشته باشد که داده را از بین می‌برد. پیش از هر آزمایش پشتیبان بگیرید و از اطلاعات واقعی استفاده نکنید. پیش از انتشار باید کلید release پایدار و نسخه‌گذاری ارتقا تنظیم شود؛ هیچ keystore یا رمز امضا نباید وارد Git شود.

## ساخت در GitHub Actions

فایل `.github/workflows/native-build.yml`:

- با push تغییرات `src-tauri` یا خود workflow اجرا می‌شود، نه هر تغییر ظاهری.
- امکان اجرای دستی با انتخاب windows/android/both دارد؛ بار اول باید workflow به GitHub ارسال و ثبت شده باشد.
- برای ویندوز از runner ویندوز و برای اندروید از runner لینوکس استفاده می‌کند.
- EXE و APK فقط به صورت artifact با نگهداری ۷ روز بارگذاری می‌شوند؛ به مخزن اضافه یا در Releases منتشر نمی‌شوند.
- به سهمیه Actions و فضای artifact نیاز دارد؛ اجرای موفق برای هر دو پلتفرم ثبت شده است (لینک زیر).
- برای دریافت خروجی workflow باید روی همین شاخه push شود. ثبت تغییرات و راه‌اندازی محلی به تنهایی workflow ابری را اجرا نمی‌کند.

## پیش از تحویل نسخه قابل استفاده

کامپایل هر دو پلتفرم و رفع خطاهای احتمالی، تست نصب/بازکردن/بستن و راه‌اندازی مجدد، حضور و غیاب، ذخیره فایل و بازیابی، جلوگیری از نوشتن هم‌زمان، قطع برنامه حین نوشتن، ارتقای دیتابیس، تست گوشی واقعی، امضای انتشار، قفل برنامه و راه بازیابی داده ضروری‌اند. حفظ اطلاعات مالی و کلید امضا مقدم بر به‌روزرسانی کم‌حجم است.

## تشخیص پیش‌نیازها

```sh
npm run native:doctor -- --windows
npm run native:doctor -- --android
```

این بررسی چیزی از شبکه نصب نمی‌کند و نبود ابزار را با exit code غیرصفر گزارش می‌دهد. فایل‌های ابزارهای محلی در `.toolchains/` از Git خارج هستند.

در بررسی نصب مستقیم این محیط، دریافت از `static.rust-lang.org`، `dl.google.com` و `deb.debian.org` با خطای TLS قطع شد. تلاش دریافت Temurin JDK از release رسمی GitHub نیز هنگام انتقال به میزبان فایل‌های انتشار قطع شد. این خطاها را نمی‌توان با sudo رفع کرد؛ منبع نامعتبر یا روش دورزدن شبکه جایگزین نشده است. مسیر عملی برای کامپایل، runnerهای مستقل Actions است.

## خروجی ساخت موفق

- اجرا: [Build native test installers #4](https://github.com/nsrrime19/golale/actions/runs/49216871225)
- commit منبع: `edd3ea0` روی شاخه `arena/74bdefad-golale`
- هر دو job ویندوز و اندروید: `success`
- [بسته ویندوز بدون امضای ناشر](https://github.com/nsrrime19/golale/actions/runs/49216871225/artifacts/16719312220) — حدود ۳٫۹ مگابایت ZIP
- [بسته اندروید ARM64 debug](https://github.com/nsrrime19/golale/actions/runs/49216871225/artifacts/16719656942) — حدود ۴۳٫۸ مگابایت ZIP

فایل‌ها artifact هستند، نه GitHub Release؛ دریافت ممکن است نیاز به ورود به GitHub داشته باشد و نگهداری آن‌ها ۷ روز است. پس از دانلود، ZIP را استخراج کنید. اطلاعات واقعی وارد نکنید؛ امضای پایدار انتشار و آزمون واقعی دستگاه هنوز انجام نشده‌اند. این موفقیت به معنای نصب ابزارهای Rust یا Android در sandbox محلی نیست.

## نسخه ۰.۱.۱ — برنامه چندروزه کلاس

ساخت هر دو پلتفرم در [اجرای موفق #5](https://github.com/nsrrime19/golale/actions/runs/49325906317) از commit `1cd8db1` تأیید شد. این نسخه انتخاب چند روز هفته، ویرایش برنامه کلاس، بررسی تداخل در همه روزهای مشترک و خواندن داده‌های تک‌روزه قبلی را دارد.

- [Windows EXE در ZIP](https://github.com/nsrrime19/golale/actions/runs/49325906317/artifacts/16775735196)
- [Android ARM64 debug APK در ZIP](https://github.com/nsrrime19/golale/actions/runs/49325906317/artifacts/16775505585)

هر ۲۰ آزمون گذشتند. بسته‌ها همچنان آزمایشی و بدون تأیید روی دستگاه واقعی هستند و artifactها ۷ روز نگهداری می‌شوند. پیش از نصب پشتیبان بگیرید؛ امضای debug اندروید ممکن است با ساخت قبلی متفاوت باشد و نصب روی قبلی را نپذیرد. پشتیبان ساختار ۲ در نسخه قدیمی برنامه قابل بازیابی نیست.

## نسخه ۰.۲.۰ — آنلاین، تقویم شمسی، پرونده استاد و اعلان

[اجرای موفق #7](https://github.com/nsrrime19/golale/actions/runs/49332385805) از commit `71e249c`: هر سه job ویندوز، اندروید و رابط مرورگر موفق شدند. شامل ۲۶ آزمون خودکار و بررسی ردشدن دسترسی ناشناس به سرور آنلاین است.

- [Windows ZIP](https://github.com/nsrrime19/golale/actions/runs/49332385805/artifacts/16776844351)
- [Android ARM64 debug ZIP](https://github.com/nsrrime19/golale/actions/runs/49332385805/artifacts/16777074532)

ثبت حساب مالک و تأیید دسترسی هنوز لازم است؛ داده‌ای از هنرجو به سرور منتقل نشده. اعلان سیستمی و بازیابی دو دستگاه نیاز به آزمایش واقعی دارند. جزئیات در [CLOUD.md](CLOUD.md) و [NOTIFICATIONS.md](NOTIFICATIONS.md) است. این بسته‌ها آزمایشی، با نگهداری ۷ روز و همان محدودیت امضای debug/بدون ناشر هستند؛ پیش از نصب پشتیبان بگیرید.

## Android back navigation (0.2.6)

The tracked `src-tauri/android/MainActivity.kt` is copied into the generated host after `android:init` (also do this for a local Android build). Its AndroidX back dispatcher sends a cancelable `golale:back` DOM event. The UI closes a form (with discard confirmation), drawer or notification panel first, then follows its bounded in-memory page stack. At home the activity is moved to the background, not finished. Keyboard/IME dismissal is normally handled by Android before the activity callback. Browser tests exercise the DOM contract; physical Android button/gesture/IME tests remain required.

Native CI is now manual-only to avoid duplicate push + dispatch builds. Dispatch `native-build.yml` with `platform=android`, `windows` or `both`; interface tests still run. Artifacts expire after seven days and are not permanent releases. Android builds remain debug-signed; a stable production signing key is still required for reliable in-place upgrades.

## Android biometric UI lock (0.2.7)

Enable in Settings → fingerprint lock after enrolling a fingerprint and screen lock in Android. Enabling and disabling both require OS authentication. The official Tauri biometric plugin performs the prompt; device PIN/pattern/password is allowed as recovery. The app never reads fingerprint templates and does not store the device credential. Only a local opt-in preference is persisted. Cold start and activity pause/visibility loss lock the UI; a prompt-in-progress guard avoids relocking during the OS's own biometric activity. Cancellation/failure does not unlock. Manual lock is available. Back from the locked UI backgrounds the task without navigating the hidden app.

This is an opt-in UI privacy lock, **not database encryption or a Supabase login/session mechanism**. The mounted app and sync may remain active behind the hidden UI so unsaved form/state is not silently reset. SQLite and exported JSON remain unencrypted; rooted/device-admin access or preference tampering is outside this protection. Anyone whose biometrics or screen credential are enrolled on the device may unlock. Android FLAG_SECURE prevents screenshots/recording and protects the recent-apps preview. There is deliberately no insecure reset/unlock button. If the OS prompt is temporarily locked out, use its device-credential fallback; do not clear app data or uninstall without a backup.

Automated tests cover initial UI gating and browser exclusion, plus existing browser flows. Actual fingerprint success/failure, cancellation, device-credential fallback, repeated background/resume and the OS enrollment/lockout cases must still be tested on a real device. The plugin and its permissions are Android-only; Windows behavior is unchanged.

## Windows in-place upgrades (0.2.9)

The NSIS template in `src-tauri/windows/installer.nsi` is derived from Tauri's `tauri-cli-v2.13.1` template (MIT OR Apache-2.0). The only behavior changes are removal of the uninstall/reinstall choice page and defaulting the **installer** to update mode even for normal double-click launches. The uninstaller's argument handling is unchanged. Existing per-user NSIS installs are overwritten in their registered location; the application must be closed. Identity (`com.golale.academy`), product name (`Golale`) and install scope are unchanged. Older-version downgrades are blocked. This is a full installer upgrade, not a delta updater. Old third-party MSI/per-machine installs are not covered.

Keep this template in sync with the pinned Tauri CLI when updating it. The manual workflow's optional `upgrade_test` installs the historical 0.2.8 installer, creates a SQLite fixture, upgrades and reinstalls the current version, then checks binary hash, version, custom installation location and unchanged database bytes. It needs the historical artifact, which expires; keep the option off for normal builds after that artifact expires. UI-only descriptions and test notifications require no database migration. Close the app and retain a backup before upgrading.

## Records and installments (0.3.0)

Student and teacher profiles expose edit/delete actions. Deletion is reversible soft deletion: active lists/counts exclude the record, while receipts and attendance remain intact. A teacher assigned to any class must first be replaced through class editing. Settings → deleted records restores a mistakenly removed profile. Deleting a student excludes their outstanding debt from active debtor reports but never subtracts collected receipts.

Student installment schedules store optional `installments` (unique ID, positive integer toman amount, ISO due date) in the existing v2 snapshot. Total scheduled amounts equal agreed tuition exactly; rounding remainder is distributed one toman at a time. Due dates advance by Jalali months and clamp month ends. No income transaction is created by registration or scheduling. Only an explicitly recorded receipt affects income. Individual installment receipts retain their installment ID; general/legacy receipts are allocated FIFO to remaining balances, so they are not collected twice. Paying later installments is supported. Editing a financial plan redistributes historical receipts FIFO without changing their amounts; tuition cannot be lowered below actual receipts. Old snapshots stay readable; existing profiles without a table can configure one via editing. Back up and update both devices before syncing these features with an older app that does not understand soft deletion or installment tables.

Unit tests cover rounding, Jalali dates, partial/legacy receipts, duplicate collection, out-of-order payments, retained financial/attendance history, and backup validation. Browser tests exercise student/teacher edit/delete, restoration, installment collection and reload persistence. Native jobs now wait for interface tests to pass, to avoid wasting build minutes after an interface failure.

## Academy operations (0.4.0)

- Cashbooks use the selected **Jalali** day/month, opening balance, net receipts/outgoings, movement and closing balance. These are book balances, not a bank connection or denomination-based physical cash count.
- Discounts reduce agreed tuition, not receipts. New enrollment accepts an explicitly **received** upfront payment; that amount alone creates an income transaction. Custom installment amounts/dates must sum exactly to the net tuition. Cash payment disables installment controls. Remaining receipts must still be recorded explicitly. Existing financial history is preserved when editing terms.
- Registration receipts show father name, course, assigned class, each weekday's times, original tuition, discount, paid amount and remaining balance; the separate installment agreement includes a table and signature lines. Printing uses the OS/WebView print dialog (PDF where supported). Printer/Android print behavior still needs on-device verification.
- Reversal entries reference the original receipt, retain its original amount/date, require a reason and cannot exceed its un-reversed balance. Cashbook effects occur on the reversal's date. **Cancellation now follows the owner's revised instruction:** it posts reversals for the student's remaining receipts and archives the profile, reducing net income. The cancellation form makes clear this is bookkeeping only, not a bank transfer. Restoring the profile does not undo refunds. This supersedes 0.3.0's deletion-with-no-financial-change UI behavior. Teacher deletion remains nonfinancial.
- The manual academy calendar stores selected holidays; it does **not** download official holidays. Classes show affected sessions and may record one replacement date/time/reason per original session. Reminders skip canceled/holiday regular meetings and include makeups. Attendance remains an explicit actual record, including when an owner knowingly records a holiday session. Weekly times can differ by day; conflict checks use the selected day's interval.
- Father name and document-delivery status are part of the synchronized record. Windows documents-folder settings are local-only. The user selects a base directory; a sanitized name with stable record-ID suffix is created after enrollment and can be opened from the profile. Renaming a student reuses the same suffix folder. The backend rejects traversal IDs and paths escaping the selected root, and launches Explorer without a shell. Folder contents are **not** included in JSON/online backup, are not uploaded, moved, or deleted when a record is canceled. A missing/locked drive is surfaced without rolling back an otherwise successful enrollment. Other platforms do not offer a fictitious Explorer folder button.

Update every device before using reversals/per-day schedules; older app versions do not understand these added records. Snapshot version remains 2 with validated optional fields to preserve existing backups and the existing cloud RPC envelope. No remote SQL schema migration is required. Build/test evidence and actual-device limits must be reported separately; successful compilation does not verify physical printers, Android system dialogs or Explorer interaction.

### 0.4.1 corrections
Class creation now requires times only for selected weekdays (no extra general time fields); legacy class times prefill the selected days when editing. New registration uses installment price as original tuition, and switching to cash preloads its price difference as discount. Cash enrollment defaults to an explicit checked settlement confirmation; uncheck it for an unpaid balance. Editing existing profiles never silently posts another receipt. Receipts leave the manual file-number space blank (`..`). Document checkboxes and native selects have compact botanical styling. Student attendance history is collapsible; selecting a saved session loads its marks/date and announces edit mode. Each selected class has its own viewable/printable register containing teacher/course, roster and recorded attendance (or blank columns when no sessions exist).

### 0.4.2 corrections
Enrollment receipt file-number area is now a truly empty printable space, not dots or an internal ID. The receipt/agreement header financial summary now contains only actual paid and balance (the agreement's installment table remains). Native select indicators are restored with `appearance:auto` to avoid field background styles hiding the former custom icon.

Windows document directories now use the student's sanitized name alone, adding a small `(2)` etc. only for collisions. A hidden `.golale-registration-id` file preserves the record link. Opening an existing UUID-suffix directory migrates its name without deleting its contents; renames follow the student's current name. An unlinked same-name directory is never silently adopted. File metadata is local and travels with a manually copied directory, not via cloud sync.

Notifications: the JS plugin's fire-and-forget send path did not propagate delivery errors. Windows now waits for a blocking native `notify-rust` call using the installed app identifier, forwarding errors; Android also awaits the native notification command rather than discarding its promise. Windows accepting a toast still does not prove a banner appeared: OS notification/banner settings, Focus Assist/Do Not Disturb and installation identity can suppress it. Test feedback therefore says the request was handed to the system, not that the user necessarily saw it. This requires physical Windows verification; CI compilation cannot establish visible system notification delivery.

### 0.4.3 fixes and artifact retention
Class edit forms are keyed by operation/record so uncontrolled values cannot carry over between classes. Time values normalize to HH:mm; editing existing legacy-overlapping classes no longer blocks metadata repairs because of conflicts that already existed. New conflicts and changing an enrolled class's course remain guarded. Regression coverage changes class title, hours, session count and notes, then reopens after reload.
Desktop shortcut creation now happens in the install section, including interactive upgrades which may skip the finish page. Upgrade checks verify the shortcut exists and points to the installed executable.
After both native builds succeed, artifact cleanup retains only the latest two complete Windows/Android build pairs and their interface checks; old installer/interface artifacts are deleted, not source history. Upgrade verification dynamically selects the most recent retained Windows artifact instead of depending on a soon-deleted historical baseline.

### 0.5.0 enrollment, classroom and register expansion
Optional student birth date (Jalali picker) and birth-certificate issuance place are validated/synchronized with the enrollment, editable in profile. Existing-person selection prefills identity for a new course enrollment; each course retains its own enrollment ID, receipts, balance and attendance (national-ID/course duplicates remain guarded). This does not retroactively merge or rewrite historical receipts.
Classes allow an unassigned teacher; unassigned classes do not falsely conflict with one another. Explicit course finish date is editable and must not precede start; ordinary reminders/dashboard sessions stop after that date. Class edit buttons remain visible, keyed forms prevent stale values, and a class roster section adds/removes/transfers existing same-course enrollments without deleting their financial or attendance history. Register users in another course using existing-person registration first.
Courses/classes offer card/list views. Enrollment upfront/cash receipts accept their actual received date, shown in payment history. Optional installment deadlines create exact scheduled amounts with blank deadlines; no overdue notification is invented for undated installments. Teacher national ID remains optional in creation and editing.
Enrollment printouts replace signatures with course start/end dates. The class register uses the supplied attendance HTML's blue two-row header, twenty student rows, notes, school/class/teacher/date fields and teacher/school signature boxes, with selectable 10/15/30-column layouts. Long rosters and courses paginate. Blank teacher worksheets are default; recorded marks can be included explicitly. Third-party scripts and remote font loaders from the supplied HTML are not embedded; the app uses its bundled Persian font offline. Physical printer page sizing still requires user verification.

### 0.5.1 provisional enrollments and existing-student placement
Temporary enrollment requires only name and received deposit (zero allowed); course is optional. It creates a visibly provisional student record and one dated income receipt for a positive deposit. The owner completes the same record via profile editing; identity and course become required, the provisional flag is cleared, and the original ID, deposit, corrections and attendance are preserved. Tuition cannot be reduced below net received money. No additional receipt is silently posted during conversion. Cancellation uses the existing audited reversal flow.
Existing-student selection is removed from the general new-student form. Each course card and each class roster now offers its own existing-student enrollment form. Different-course enrollment reuses identity but creates an independent course contract/ledger after payment terms confirmation. Existing same-course records are managed in the class membership checklist rather than duplicated. Provisional records must be completed before reusing identity for another course.

### 0.5.2 visible student, payment and documents notes
The student profile now has an explicitly titled, multiline student-notes/document-status section. New optional `documentsNotes` metadata can be entered during registration and edited in the profile independently of the existing general `notes` value. Old general notes remain intact and visible; no automatic reclassification or overwrite is performed. Student payment history now displays each receipt's own note and every correction/reversal reason directly below its date/method/amount; empty notes have explicit placeholders. The existing finance ledger and payment receipts retain their notes. Notes render as plain React text, preserve newlines and wrap long content; they are not injected as HTML or silently included in enrollment printouts.
