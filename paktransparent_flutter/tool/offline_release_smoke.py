"""Exercise the signed distribution APK on the disposable offline CI emulator."""
import os
import pathlib
import re
import subprocess
import time
import xml.etree.ElementTree as ET

SERIAL = "emulator-5554"
PACKAGE = "com.paktransparent.offline"
ACTIVITY = PACKAGE + "/com.paktransparent.app.MainActivity"
TEMP = pathlib.Path(os.environ["RUNNER_TEMP"])
FIXTURE = "Fictional offline release test report"


def adb(*args):
    return subprocess.check_output(["adb", "-s", SERIAL, *args], text=True, timeout=45)


def hierarchy():
    adb("shell", "uiautomator", "dump", "/sdcard/offline-window.xml")
    xml = adb("shell", "cat", "/sdcard/offline-window.xml")
    return ET.fromstring(xml), xml


def labels(node):
    return [node.get("text", ""), node.get("content-desc", "")]


def wait_node(predicate, name, seconds=50):
    deadline = time.monotonic() + seconds
    last = ""
    while time.monotonic() < deadline:
        try:
            root, last = hierarchy()
            for node in root.iter("node"):
                if predicate(node):
                    return node
        except (ET.ParseError, subprocess.SubprocessError):
            pass
        time.sleep(1)
    (TEMP / "offline-ui-failure.xml").write_text(last, encoding="utf-8")
    raise AssertionError(f"Release UI did not show {name}: {last[:4000]}")


def text_node(label):
    return wait_node(lambda n: any(label in v for v in labels(n)), label)


def tap(node):
    values = list(map(int, re.findall(r"\d+", node.get("bounds", ""))))
    assert len(values) == 4 and values[2] > values[0] and values[3] > values[1], node.attrib
    adb("shell", "input", "tap", str((values[0] + values[2]) // 2), str((values[1] + values[3]) // 2))


def launch():
    adb("shell", "am", "force-stop", PACKAGE)
    out = adb("shell", "am", "start", "-W", "-n", ACTIVITY)
    assert "Status: ok" in out, out
    text_node("OFFLINE PILOT")
    assert adb("shell", "pidof", PACKAGE).strip()


def screenshot(name):
    with (TEMP / name).open("wb") as f:
        subprocess.run(["adb", "-s", SERIAL, "exec-out", "screencap", "-p"], stdout=f, check=True, timeout=20)


# Fresh installed distribution APK, no backend or reverse tunnel.
assert not adb("reverse", "--list").strip()
assert adb("shell", "settings", "get", "global", "wifi_on").strip() == "0"
assert adb("shell", "settings", "get", "global", "mobile_data").strip() == "0"
launch()
screenshot("offline-home.png")
tap(text_node("New local report"))
editor = wait_node(lambda n: n.get("class") == "android.widget.EditText", "report description field")
tap(editor)
adb("shell", "input", "text", FIXTURE.replace(" ", "%s"))
# Emulator may have a physical keyboard; only dismiss an actually shown IME.
ime = adb("shell", "dumpsys", "input_method")
if re.search(r"(?:mInputShown|mIsInputViewShown|isInputViewShown)=true", ime):
    adb("shell", "input", "keyevent", "4")
tap(text_node("Save on phone"))
text_node(FIXTURE)
launch()
tap(text_node("My drafts"))
text_node(FIXTURE)
screenshot("offline-draft.png")
print("Exact signed release APK: cold launch and fictional local draft survived force-stop, no networking or ADB reverse.")
