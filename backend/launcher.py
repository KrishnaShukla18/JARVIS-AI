"""
Safe, allowlist-based Windows desktop application detector and launcher.

Security principles:
- Strict APP_ALLOWLIST only — never executes arbitrary shell commands or raw paths.
- Never uses shell=True in subprocess calls.
- Never asks for, intercepts, or stores user passwords or credentials.
- Verifies installation via standard Windows locations, registry App Paths,
  Start Menu shortcuts (including Chrome/Edge PWAs), and Start Apps (UWP/Store).
- Falls back to opening the allowlisted https:// URL in the default browser
  when the desktop app is not installed or fails to launch.
- Never reports success unless a real launch or browser handoff succeeded.
"""

from __future__ import annotations

import json
import logging
import os
import shutil
import subprocess
import time
import webbrowser
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

logger = logging.getLogger("jarvis.launcher")

IS_WINDOWS = os.name == "nt"

if IS_WINDOWS:
    import winreg
else:  # pragma: no cover
    winreg = None


@dataclass(frozen=True)
class AppSpec:
    key: str
    display_name: str
    display_name_hi: str
    exe_names: Tuple[str, ...] = ()
    known_paths: Tuple[str, ...] = ()
    registry_app_paths: Tuple[str, ...] = ()
    start_menu_keywords: Tuple[str, ...] = ()
    uwp_keywords: Tuple[str, ...] = ()
    protocol_schemes: Tuple[str, ...] = ()
    fallback_url: Optional[str] = None
    website_only: bool = False


def _expand(pattern: str) -> Path:
    return Path(os.path.expandvars(pattern))


# Strict allowlist of supported applications and safe browser fallbacks
APP_ALLOWLIST: Dict[str, AppSpec] = {
    "youtube": AppSpec(
        key="youtube",
        display_name="YouTube",
        display_name_hi="यूट्यूब",
        start_menu_keywords=("youtube",),
        uwp_keywords=("youtube",),
        fallback_url="https://www.youtube.com",
    ),
    "spotify": AppSpec(
        key="spotify",
        display_name="Spotify",
        display_name_hi="स्पॉटिफाई",
        exe_names=("Spotify.exe",),
        known_paths=(
            r"%APPDATA%\Spotify\Spotify.exe",
            r"%LOCALAPPDATA%\Spotify\Spotify.exe",
        ),
        registry_app_paths=("Spotify.exe",),
        start_menu_keywords=("spotify",),
        uwp_keywords=("spotify",),
        protocol_schemes=("spotify",),
        fallback_url="https://open.spotify.com",
    ),
    "whatsapp": AppSpec(
        key="whatsapp",
        display_name="WhatsApp",
        display_name_hi="व्हाट्सएप",
        exe_names=("WhatsApp.exe",),
        known_paths=(
            r"%LOCALAPPDATA%\WhatsApp\WhatsApp.exe",
        ),
        registry_app_paths=("WhatsApp.exe",),
        start_menu_keywords=("whatsapp",),
        uwp_keywords=("whatsapp",),
        protocol_schemes=("whatsapp",),
        fallback_url="https://web.whatsapp.com",
    ),
    "vscode": AppSpec(
        key="vscode",
        display_name="Visual Studio Code",
        display_name_hi="विजुअल स्टूडियो कोड",
        exe_names=("Code.exe",),
        known_paths=(
            r"%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe",
            r"%PROGRAMFILES%\Microsoft VS Code\Code.exe",
            r"%PROGRAMFILES(X86)%\Microsoft VS Code\Code.exe",
        ),
        registry_app_paths=("Code.exe",),
        start_menu_keywords=("visual studio code",),
        fallback_url="https://vscode.dev",
    ),
    "chrome": AppSpec(
        key="chrome",
        display_name="Google Chrome",
        display_name_hi="गूगल क्रोम",
        exe_names=("chrome.exe",),
        known_paths=(
            r"%PROGRAMFILES%\Google\Chrome\Application\chrome.exe",
            r"%PROGRAMFILES(X86)%\Google\Chrome\Application\chrome.exe",
            r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe",
        ),
        registry_app_paths=("chrome.exe",),
        start_menu_keywords=("google chrome",),
        fallback_url="https://www.google.com",
    ),
    "notepad": AppSpec(
        key="notepad",
        display_name="Notepad",
        display_name_hi="नोटपैड",
        exe_names=("notepad.exe",),
        known_paths=(
            r"%WINDIR%\System32\notepad.exe",
            r"%WINDIR%\notepad.exe",
        ),
        uwp_keywords=("windows notepad", "notepad"),
    ),
    "calculator": AppSpec(
        key="calculator",
        display_name="Calculator",
        display_name_hi="कैलकुलेटर",
        exe_names=("calc.exe",),
        known_paths=(
            r"%WINDIR%\System32\calc.exe",
        ),
        uwp_keywords=("calculator",),
    ),
    "explorer": AppSpec(
        key="explorer",
        display_name="File Explorer",
        display_name_hi="फ़ाइल एक्सप्लोरर",
        exe_names=("explorer.exe",),
        known_paths=(
            r"%WINDIR%\explorer.exe",
        ),
    ),
    "terminal": AppSpec(
        key="terminal",
        display_name="Windows Terminal",
        display_name_hi="विंडोज़ टर्मिनल",
        exe_names=("wt.exe", "powershell.exe"),
        known_paths=(
            r"%LOCALAPPDATA%\Microsoft\WindowsApps\wt.exe",
            r"%WINDIR%\System32\WindowsPowerShell\v1.0\powershell.exe",
        ),
        uwp_keywords=("windows terminal",),
    ),
    "google": AppSpec(
        key="google",
        display_name="Google",
        display_name_hi="गूगल",
        fallback_url="https://www.google.com",
        website_only=True,
    ),
    "gmail": AppSpec(
        key="gmail",
        display_name="Gmail",
        display_name_hi="जीमेल",
        fallback_url="https://mail.google.com",
        website_only=True,
    ),
    "github": AppSpec(
        key="github",
        display_name="GitHub",
        display_name_hi="गिटहब",
        fallback_url="https://github.com",
        website_only=True,
    ),
    "wikipedia": AppSpec(
        key="wikipedia",
        display_name="Wikipedia",
        display_name_hi="विकिपीडिया",
        fallback_url="https://www.wikipedia.org",
        website_only=True,
    ),
    "maps": AppSpec(
        key="maps",
        display_name="Google Maps",
        display_name_hi="गूगल मैप्स",
        fallback_url="https://maps.google.com",
        website_only=True,
    ),
}

# Lightweight cache for Start Menu Apps (UWP / Store apps)
_start_apps_cache: Tuple[float, List[Dict[str, str]]] = (0.0, [])
_START_APPS_TTL_SECONDS = 60.0


def _get_start_apps() -> List[Dict[str, str]]:
    """Return Windows Start Menu / UWP apps using a fixed read-only command."""
    global _start_apps_cache
    if not IS_WINDOWS:
        return []

    now = time.monotonic()
    cached_at, cached_items = _start_apps_cache
    if cached_at > 0 and (now - cached_at) < _START_APPS_TTL_SECONDS:
        return cached_items

    try:
        completed = subprocess.run(
            [
                "powershell.exe",
                "-NoProfile",
                "-NonInteractive",
                "-Command",
                "Get-StartApps | Select-Object Name, AppID | ConvertTo-Json -Compress",
            ],
            capture_output=True,
            text=True,
            timeout=12,
            check=False,
        )
        raw = (completed.stdout or "").strip()
        if not raw:
            _start_apps_cache = (now, [])
            return []
        parsed = json.loads(raw)
        if isinstance(parsed, dict):
            parsed = [parsed]
        items = [
            {"Name": str(item.get("Name", "")), "AppID": str(item.get("AppID", ""))}
            for item in parsed
            if isinstance(item, dict) and item.get("Name") and item.get("AppID")
        ]
        _start_apps_cache = (now, items)
        return items
    except Exception as exc:
        logger.warning("Get-StartApps query failed: %s", exc)
        _start_apps_cache = (now - (_START_APPS_TTL_SECONDS - 30.0), [])
        return []


def _find_registry_app_path(exe_name: str) -> Optional[Path]:
    """Safely look up an executable under Windows App Paths registry keys."""
    if not IS_WINDOWS or winreg is None:
        return None
    subkey = rf"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\{exe_name}"
    for hive in (winreg.HKEY_CURRENT_USER, winreg.HKEY_LOCAL_MACHINE):
        try:
            with winreg.OpenKey(hive, subkey) as key:
                value, _ = winreg.QueryValueEx(key, "")
                if value:
                    candidate = Path(str(value).strip().strip('"'))
                    if candidate.is_file():
                        return candidate
        except OSError:
            continue
    return None


def _is_protocol_registered(scheme: str) -> bool:
    """Return True only if the Windows URL protocol handler is genuinely registered."""
    if not IS_WINDOWS or winreg is None:
        return False
    try:
        with winreg.OpenKey(winreg.HKEY_CLASSES_ROOT, scheme) as key:
            winreg.QueryValueEx(key, "URL Protocol")
            with winreg.OpenKey(key, r"shell\open\command"):
                return True
    except OSError:
        return False


def _start_menu_dirs() -> List[Path]:
    dirs: List[Path] = []
    for env_var in ("APPDATA", "PROGRAMDATA"):
        base = os.environ.get(env_var)
        if base:
            p = Path(base) / r"Microsoft\Windows\Start Menu\Programs"
            if p.is_dir():
                dirs.append(p)
    return dirs


def _find_start_menu_shortcut(keywords: Tuple[str, ...]) -> Optional[Path]:
    """Find a .lnk shortcut inside Start Menu Programs (detects desktop apps & PWAs)."""
    if not IS_WINDOWS or not keywords:
        return None
    lower_keywords = [k.lower() for k in keywords]
    for root in _start_menu_dirs():
        try:
            for shortcut in root.rglob("*.lnk"):
                stem = shortcut.stem.lower()
                # Ignore uninstallers / documentation shortcuts
                if any(bad in stem for bad in ("uninstall", "readme", "help", "updater")):
                    continue
                if any(kw == stem or kw in stem for kw in lower_keywords):
                    return shortcut
        except OSError as exc:
            logger.debug("Skipping Start Menu dir %s: %s", root, exc)
    return None


def _find_uwp_app_id(keywords: Tuple[str, ...]) -> Optional[str]:
    """Match a Store/UWP app AppID from cached Get-StartApps list."""
    if not IS_WINDOWS or not keywords:
        return None
    apps = _get_start_apps()
    lower_keywords = [k.lower() for k in keywords]

    # Prefer exact name match first, then substring match
    for kw in lower_keywords:
        for item in apps:
            if item["Name"].strip().lower() == kw:
                return item["AppID"]

    for kw in lower_keywords:
        for item in apps:
            name_lower = item["Name"].strip().lower()
            if "uninstall" in name_lower:
                continue
            if kw in name_lower:
                return item["AppID"]
    return None


def detect_app(app_key: str) -> Dict[str, Any]:
    """Inspect whether an allowlisted application is installed on Windows."""
    spec = APP_ALLOWLIST.get(app_key)
    if spec is None:
        return {"installed": False, "source": None, "target": None}
    if spec.website_only:
        return {"installed": False, "source": "website_only", "target": spec.fallback_url}

    # 1. Registry App Paths
    for reg_name in spec.registry_app_paths:
        reg_path = _find_registry_app_path(reg_name)
        if reg_path:
            return {"installed": True, "source": "registry_exe", "target": str(reg_path)}

    # 2. Known absolute installation paths
    for raw_path in spec.known_paths:
        candidate = _expand(raw_path)
        if candidate.is_file():
            return {"installed": True, "source": "executable", "target": str(candidate)}

    # 3. PATH lookup via shutil.which
    for exe_name in spec.exe_names:
        found = shutil.which(exe_name)
        if found and Path(found).is_file():
            return {"installed": True, "source": "path_exe", "target": found}

    # 4. Start Menu shortcut (.lnk — catches Chrome/Edge PWAs like YouTube too!)
    shortcut = _find_start_menu_shortcut(spec.start_menu_keywords)
    if shortcut:
        return {"installed": True, "source": "start_menu_shortcut", "target": str(shortcut)}

    # 5. Microsoft Store / UWP app via Get-StartApps
    app_id = _find_uwp_app_id(spec.uwp_keywords)
    if app_id:
        return {"installed": True, "source": "uwp_app", "target": app_id}

    # 6. Registered URL protocol scheme (e.g., spotify:, whatsapp:)
    for scheme in spec.protocol_schemes:
        if _is_protocol_registered(scheme):
            return {"installed": True, "source": "protocol", "target": f"{scheme}:"}

    return {"installed": False, "source": None, "target": None}


def _launch_detected(source: str, target: str) -> Tuple[bool, Optional[str]]:
    """Safely launch a verified local executable, shortcut, UWP AppID, or protocol."""
    try:
        if source in ("registry_exe", "executable", "path_exe"):
            proc = subprocess.Popen(
                [target],
                shell=False,
                close_fds=True,
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            # Brief check to catch immediate failure exit codes (0 is ok for launcher stubs like calc/wt)
            time.sleep(0.15)
            exit_code = proc.poll()
            if exit_code is not None and exit_code != 0:
                return False, f"Process exited immediately with code {exit_code}"
            return True, None

        if source == "start_menu_shortcut":
            os.startfile(target)  # type: ignore[attr-defined]
            return True, None

        if source == "uwp_app":
            proc = subprocess.Popen(
                ["explorer.exe", f"shell:AppsFolder\\{target}"],
                shell=False,
                close_fds=True,
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            time.sleep(0.15)
            exit_code = proc.poll()
            if exit_code is not None and exit_code not in (0, 1):
                # explorer.exe commonly returns 0 or 1 when delegating to an existing shell host
                return False, f"UWP launcher exited with code {exit_code}"
            return True, None

        if source == "protocol":
            os.startfile(target)  # type: ignore[attr-defined]
            return True, None

        return False, f"Unsupported launch source: {source}"
    except Exception as exc:
        logger.exception("Failed launching (%s) %s", source, target)
        return False, str(exc)


def _open_in_default_browser(url: str) -> Tuple[bool, Optional[str]]:
    """Open an allowlisted https:// URL in the user's default browser."""
    if not url.startswith("https://"):
        return False, "Blocked non-HTTPS URL"
    try:
        opened = webbrowser.open(url, new=2, autoraise=True)
        if not opened:
            return False, "Default browser returned False"
        return True, None
    except Exception as exc:
        logger.exception("Failed opening browser URL %s", url)
        return False, str(exc)


def launch_app(app_key: str, lang: str = "en-IN") -> Dict[str, Any]:
    """
    Intelligent desktop-first app launch with automatic browser fallback.

    1. Verify app_key is in APP_ALLOWLIST.
    2. Detect whether the desktop/PWA/Store app is installed on Windows.
    3. If installed, attempt to launch the real desktop application.
    4. If not installed OR launching fails, fall back to opening the
       allowlisted HTTPS URL in the default browser.
    5. Return honest structured status — never report fake success.
    """
    is_hindi = lang == "hi-IN"
    spec = APP_ALLOWLIST.get(app_key)
    if spec is None:
        return {
            "ok": False,
            "app": app_key,
            "launch_mode": "unsupported",
            "installed": False,
            "source": None,
            "target": None,
            "fallback_url": None,
            "message": (
                f'क्षमा करें सर, "{app_key}" सुरक्षित ऐप सूची में नहीं है।'
                if is_hindi
                else f'Sorry Sir, "{app_key}" is not in the allowed applications list.'
            ),
        }

    label = spec.display_name_hi if is_hindi else spec.display_name

    # Step 1: Detect & try desktop app (unless website_only)
    detection = detect_app(app_key)
    launch_error: Optional[str] = None

    if not spec.website_only and detection["installed"] and detection["source"] and detection["target"]:
        logger.info("Detected %s via %s -> %s", app_key, detection["source"], detection["target"])
        launched, launch_error = _launch_detected(detection["source"], detection["target"])
        if launched:
            return {
                "ok": True,
                "app": app_key,
                "launch_mode": "desktop",
                "installed": True,
                "source": detection["source"],
                "target": detection["target"],
                "fallback_url": spec.fallback_url,
                "message": (
                    f"{label} डेस्कटॉप ऐप लॉन्च कर दिया गया है, सर।"
                    if is_hindi
                    else f"Launched the installed {label} desktop app, Sir."
                ),
            }
        logger.warning("Desktop launch failed for %s (%s); attempting fallback.", app_key, launch_error)

    # Step 2: Browser fallback if an allowlisted fallback URL exists
    if spec.fallback_url:
        opened, browser_error = _open_in_default_browser(spec.fallback_url)
        if opened:
            if spec.website_only:
                msg = (
                    f"{label} आपके डिफ़ॉल्ट ब्राउज़र में खोल दिया गया है, सर।"
                    if is_hindi
                    else f"Opened {label} in your default browser, Sir."
                )
                mode = "website"
            elif detection["installed"] and launch_error:
                msg = (
                    f"{label} डेस्कटॉप ऐप लॉन्च नहीं हो सका, इसलिए {spec.fallback_url} डिफ़ॉल्ट ब्राउज़र में खोल दिया गया है, सर।"
                    if is_hindi
                    else f"Could not launch the {label} desktop app ({launch_error}), so I opened {spec.fallback_url} in your default browser, Sir."
                )
                mode = "browser_fallback"
            else:
                msg = (
                    f"{label} इस लैपटॉप पर इंस्टॉल नहीं मिला, इसलिए {spec.fallback_url} डिफ़ॉल्ट ब्राउज़र में खोल दिया गया है, सर।"
                    if is_hindi
                    else f"{label} is not installed on this laptop, so I opened {spec.fallback_url} in your default browser, Sir."
                )
                mode = "browser_fallback"

            return {
                "ok": True,
                "app": app_key,
                "launch_mode": mode,
                "installed": bool(detection["installed"]),
                "source": "default_browser",
                "target": spec.fallback_url,
                "fallback_url": spec.fallback_url,
                "desktop_error": launch_error,
                "message": msg,
            }

        return {
            "ok": False,
            "app": app_key,
            "launch_mode": "failed",
            "installed": bool(detection["installed"]),
            "source": None,
            "target": spec.fallback_url,
            "fallback_url": spec.fallback_url,
            "message": (
                f"{label} लॉन्च नहीं किया जा सका और ब्राउज़र फ़ॉलबैक भी विफल रहा ({browser_error}), सर।"
                if is_hindi
                else f"Failed to launch {label} and browser fallback also failed ({browser_error}), Sir."
            ),
        }

    # Step 3: No desktop app found and no web fallback configured
    reason = launch_error or "Not installed or not found on this Windows device"
    return {
        "ok": False,
        "app": app_key,
        "launch_mode": "failed",
        "installed": bool(detection["installed"]),
        "source": detection["source"],
        "target": detection["target"],
        "fallback_url": None,
        "message": (
            f"{label} लॉन्च नहीं किया जा सका, सर ({reason})।"
            if is_hindi
            else f"Could not launch {label}, Sir ({reason})."
        ),
    }


def list_allowlisted_apps() -> List[Dict[str, Any]]:
    """Return status summary for every allowlisted app."""
    results: List[Dict[str, Any]] = []
    for key, spec in APP_ALLOWLIST.items():
        detection = detect_app(key)
        results.append(
            {
                "key": key,
                "name": spec.display_name,
                "name_hi": spec.display_name_hi,
                "website_only": spec.website_only,
                "installed": bool(detection["installed"]),
                "source": detection["source"],
                "fallback_url": spec.fallback_url,
            }
        )
    return results
