"""Taps through the Android app in a running emulator and prints each screenshot as base64, for .github/workflows/android-check.yml."""
from __future__ import annotations

import base64
import io
import re
import subprocess
import sys
import time
from xml.etree import ElementTree

from PIL import Image

APP = "gr.hypermarket.app"
failed: list[str] = []


def adb(*args: str, check: bool = True) -> bytes:
    return subprocess.run(["adb", *args], check=check, capture_output=True, timeout=120).stdout


def sh(cmd: str) -> str:
    return adb("shell", cmd, check=False).decode(errors="replace")


def send(name: str, image: Image.Image) -> None:
    out = io.BytesIO()
    image.convert("RGB").save(out, "JPEG", quality=72)
    text = base64.b64encode(out.getvalue()).decode()
    print(f"@@SHOT {name}")
    for i in range(0, len(text), 4000):
        print(f"@@{text[i:i + 4000]}")
    print("@@END", flush=True)


def shot(name: str) -> None:
    image = Image.open(io.BytesIO(adb("exec-out", "screencap", "-p")))
    send(name, image.resize((432, round(image.height * 432 / image.width))))


def find(label: str, last: bool = False) -> tuple[int, int] | None:
    sh("uiautomator dump /sdcard/ui.xml")
    raw = adb("exec-out", "cat", "/sdcard/ui.xml", check=False)
    try:
        nodes = list(ElementTree.fromstring(raw).iter("node"))
    except ElementTree.ParseError:
        return None
    hits = [n for n in nodes if re.fullmatch(label, n.get("content-desc") or "") or re.fullmatch(label, n.get("text") or "")]
    if not hits:
        return None
    x1, y1, x2, y2 = map(int, re.findall(r"\d+", hits[-1 if last else 0].get("bounds", "")))
    return (x1 + x2) // 2, (y1 + y2) // 2


def tap(label: str, wait: float = 1.6, last: bool = False) -> bool:
    for _ in range(6):
        if at := find(label, last):
            sh(f"input tap {at[0]} {at[1]}")
            time.sleep(wait)
            return True
        time.sleep(1)
    failed.append(label)
    print(f"NOT FOUND: {label}", flush=True)
    shot(f"missing-{len(failed)}")
    return False


def film(name: str, act: str, seconds: int = 3) -> None:
    """A strip of frames, 60 ms apart, from the moment something starts to move."""
    rec = subprocess.Popen(["adb", "shell", f"screenrecord --bit-rate 12000000 --time-limit {seconds} /sdcard/a.mp4"])
    time.sleep(1.2)
    sh(act)
    rec.wait()
    time.sleep(0.5)
    adb("pull", "/sdcard/a.mp4", "a.mp4")
    subprocess.run("rm -rf frames && mkdir frames && ffmpeg -loglevel error -i a.mp4 -vf fps=30,scale=216:-1 frames/%03d.png", shell=True, check=True)
    import glob
    frames = [Image.open(f).convert("RGB") for f in sorted(glob.glob("frames/*.png"))]
    first = next((i for i, f in enumerate(frames) if i and f.tobytes() != frames[0].tobytes() and differs(f, frames[0])), 1)
    picked = frames[max(0, first - 1):first + 15:2] or frames[-8:]
    strip = Image.new("RGB", (sum(f.width + 6 for f in picked), picked[0].height), "#888888")
    for i, f in enumerate(picked):
        strip.paste(f, (i * (f.width + 6), 0))
    print(f"{name}: {len(frames)} frames, moves from {first}")
    send(name, strip)


def differs(a: Image.Image, b: Image.Image) -> bool:
    from PIL import ImageChops, ImageStat
    return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) > 1.5


def fresh() -> None:
    """Starts again from Home, so one problem doesn't hide the rest."""
    sh(f"am force-stop {APP}")
    sh(f"monkey -p {APP} -c android.intent.category.LAUNCHER 1")
    time.sleep(7)


def back() -> None:
    sh("input keyevent 4")
    time.sleep(1.5)


def main(apk: str) -> None:
    adb("reverse", "tcp:8000", "tcp:8000")
    sh("echo 'chrome --disable-fre --no-default-browser-check --no-first-run' > /data/local/tmp/chrome-command-line")
    sh("am set-debug-app --persistent com.android.chrome")
    sh("settings put system screen_off_timeout 1800000")
    adb("install", "-g", apk)
    sh("logcat -c")
    sh(f"monkey -p {APP} -c android.intent.category.LAUNCHER 1")
    time.sleep(12)
    shot("00-sign-in")
    tap(".*Google.*", 10)
    shot("01-home")

    wallet = find("Κάρτες")
    if wallet:
        film("02-wallet-opens", f"input tap {wallet[0]} {wallet[1]}")
        time.sleep(4)  # the emulator draws without a graphics chip
        shot("03-wallet")
        size = list(map(int, re.findall(r"\d+", sh("wm size"))))[-2:]
        w, h = size
        film("04-swipe-cards", f"input swipe {int(w * .8)} {int(h * .36)} {int(w * .3)} {int(h * .36)} 180")
        shot("04b-after-swipe")
        for ms in (350, 700):
            sh(f"input swipe {int(w * .8)} {int(h * .36)} {int(w * .3)} {int(h * .36)} {ms}")
            time.sleep(2)
            shot(f"04c-after-{ms}ms-swipe")
        film("05-card-rises", f"input tap {w // 2} {int(h * .36)}")
        shot("06-barcode")
        tap("Πλήρης φωτεινότητα", 2, last=True)
        shot("07-bright")
        back()
        back()
        film("08-wallet-closes", "input keyevent 4")
        shot("09-home-again")
    fresh()
    tap("Ειδοποιήσεις.*")
    shot("10-alerts")
    tap("Παρακολουθώ")
    shot("11-watching")
    back()
    fresh()
    tap("Προσφορές", last=True)
    shot("12-deals")
    tap("Πόντοι")
    shot("13-points")
    tap("Φυλλάδια")
    shot("14-flyers")
    if at := find("(?:ΑΒ|AB) Βασιλόπουλος, .*"):
        film("15-flyer-opens", f"input tap {at[0]} {at[1]}")
        shot("16-flyer")
        back()
    fresh()
    tap("Λίστα.*", last=True)
    shot("17-list")
    tap("Μασούτης.*")
    shot("18-optimizer")
    tap("Αναζήτηση", last=True)
    shot("19-search")
    tap("Αναζήτηση", last=True)
    sh("input text milk")
    time.sleep(3)
    shot("20-results-keyboard")
    sh("input keyevent 111")
    time.sleep(1)
    tap("Γάλα.*")
    shot("21-product")
    size = list(map(int, re.findall(r"\d+", sh("wm size"))))[-2:]
    sh(f"input swipe {size[0] // 2} {int(size[1] * .75)} {size[0] // 2} {int(size[1] * .15)} 300")
    time.sleep(1.5)
    shot("22-product-full")
    back()
    fresh()
    sh("cmd uimode night yes")
    time.sleep(2)
    tap("Αρχική", last=True)
    shot("23-dark-home")

    print("---- app log")
    print(sh(f"logcat -d -v brief ReactNativeJS:V AndroidRuntime:E *:S | tail -n 60"))
    if not sh(f"pidof {APP}").strip():
        failed.append("the app is no longer running")
    if failed:
        sys.exit(f"Problems: {failed}")


if __name__ == "__main__":
    main(sys.argv[1])
