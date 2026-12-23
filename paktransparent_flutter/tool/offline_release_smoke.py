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
FIXTURE = "FictionalOfflineReleaseTestReport20261223"


def adb(*args):
    return subprocess.check_output(["adb", "-s", SERIAL, *args], text=True, timeout=45)


def assert_offline():
    # svc data/wifi are asynchronous; require actual settled state, never
    # merely trust the command exit status. No network is enabled by a retry.
    deadline = time.monotonic() + 60
    while True:
        state = {key: adb("shell", "settings", "get", "global", key).strip()
                 for key in ("airplane_mode_on", "wifi_on", "mobile_data")}
        reverse = adb("reverse", "--list").strip()
        if state == {"airplane_mode_on": "1", "wifi_on": "0", "mobile_data": "0"} and not reverse:
            return
        if time.monotonic() >= deadline:
            raise AssertionError(f"Emulator network did not settle offline: {state}; reverse={reverse!r}")
        time.sleep(2)


def hierarchy():
    adb("shell", "uiautomator", "dump", "/sdcard/offline-window.xml")
    xml = adb("shell", "cat", "/sdcard/offline-window.xml")
    return ET.fromstring(xml), xml


def labels(node):
    return [" ".join(node.get(key, "").split()) for key in ("text", "content-desc")]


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
    try:
        visible = [(n.get("class"), n.get("clickable"), n.get("bounds"), labels(n))
                   for n in ET.fromstring(last).iter("node") if any(labels(n))]
    except ET.ParseError:
        visible = []
    raise AssertionError(f"Release UI did not show {name}; visible labels: {visible[:100]}")


def text_node(label):
    return wait_node(lambda n: any(label in v for v in labels(n)), label)


def button(label):
    return wait_node(
        lambda n: n.get("clickable") == "true"
        and n.get("enabled") == "true"
        and any(label in value for value in labels(n)),
        "clickable " + label,
    )


def tap(node):
    values = list(map(int, re.findall(r"\d+", node.get("bounds", ""))))
    assert len(values) == 4 and values[2] > values[0] and values[3] > values[1], node.attrib
    adb("shell", "input", "tap", str((values[0] + values[2]) // 2), str((values[1] + values[3]) // 2))


def launch():
    assert_offline()
    # The Google APIs emulator's Pixel Launcher can ANR after its first
    # display setup. Stop only that unrelated launcher in the disposable
    # emulator, never dismiss an ANR from the app under test.
    adb("shell", "am", "force-stop", "com.google.android.apps.nexuslauncher")
    adb("shell", "am", "force-stop", PACKAGE)
    out = adb("shell", "am", "start", "-W", "-n", ACTIVITY)
    assert "Status: ok" in out, out
    text_node("OFFLINE PILOT")
    assert adb("shell", "pidof", PACKAGE).strip()


def screenshot(name):
    with (TEMP / name).open("wb") as f:
        subprocess.run(["adb", "-s", SERIAL, "exec-out", "screencap", "-p"], stdout=f, check=True, timeout=20)


# Fresh installed distribution APK, no backend or reverse tunnel.
assert_offline()
launch()
screenshot("offline-home.png")
tap(button("New local report"))
editor = wait_node(lambda n: n.get("class") == "android.widget.EditText", "report description field")
tap(editor)
wait_node(lambda n: n.get("class") == "android.widget.EditText" and n.get("focused") == "true",
          "focused report description")
adb("shell", "input", "text", FIXTURE)
wait_node(lambda n: n.get("class") == "android.widget.EditText"
          and any(FIXTURE in value for value in labels(n)), "exact entered fictional report")
print("Exact fictional report entered in release app", flush=True)
# Emulator may have a physical keyboard; only dismiss an actually shown IME.
ime = adb("shell", "dumpsys", "input_method")
if re.search(r"(?:mInputShown|mIsInputViewShown|isInputViewShown)=true", ime):
    adb("shell", "input", "keyevent", "4")
tap(button("Save on phone"))
text_node("Saved locally")
text_node(FIXTURE)
print("Fictional report saved locally in release app", flush=True)
launch()
tap(button("My drafts"))
text_node(FIXTURE)
screenshot("offline-draft.png")
assert_offline()
print("Exact signed release APK: cold launch and fictional local draft survived force-stop, no networking or ADB reverse.")
