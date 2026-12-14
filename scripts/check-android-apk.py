"""Reject a supposedly universal APK unless both real-device ARM libraries exist."""
from pathlib import Path
from zipfile import ZipFile

root = Path('src-tauri/gen/android/app/build/outputs/apk')
apks = sorted(root.rglob('*.apk'))
if not apks:
    raise SystemExit('No APK produced')
for apk in apks:
    with ZipFile(apk) as archive:
        names = set(archive.namelist())
        for abi in ('arm64-v8a', 'armeabi-v7a'):
            required = f'lib/{abi}/libapp_lib.so'
            if required not in names:
                raise SystemExit(f'{apk}: missing {required}; not a universal ARM APK')
        print(f'PASS {apk}: ARM64 and ARM32 app libraries present')
