"""Create one distributable Windows BAT containing the app and bootstrap.

Only application sources are embedded. Existing Node.js, Go and GCC are used;
application libraries are prepared with npm ci and go mod tidy.
"""
from pathlib import Path
import base64
import hashlib
import io
import os
import textwrap
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "HappyVoucher.bat"
EXCLUDED_DIRS = {"node_modules", ".git", ".next", ".next-qa", "out", ".logs", ".cache", ".tools", ".firebase", "__pycache__"}


def application_files():
    for folder in ("web", "api"):
        for directory, directories, filenames in os.walk(ROOT / folder):
            directory = Path(directory)
            directories[:] = sorted(name for name in directories
                if name not in EXCLUDED_DIRS
                and not (directory == ROOT / "api" and name in {"data", "bin"})
                and not (directory / name).is_symlink())
            for filename in sorted(filenames):
                path = directory / filename
                relative = path.relative_to(ROOT)
                if not path.is_file() or path.is_symlink():
                    continue
                if path.name.startswith(".env") and path.name != ".env.example":
                    continue
                if path.suffix.lower() in {".log", ".db", ".sqlite", ".tsbuildinfo", ".pem", ".p12", ".pfx", ".key"}:
                    continue
                if "service-account" in path.name.lower() or "credentials" in path.name.lower():
                    continue
                if path.name == "next-env.d.ts":
                    continue
                yield relative.as_posix(), path.read_bytes()
    for name in ("README.md", "start.ps1"):
        yield name, (ROOT / name).read_bytes()


def main():
    files = list(application_files())
    archive = io.BytesIO()
    with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as package:
        for name, data in files:
            item = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            item.compress_type = zipfile.ZIP_DEFLATED
            package.writestr(item, data)
    payload = archive.getvalue()
    digest = hashlib.sha256(payload).hexdigest()
    header = textwrap.dedent(r'''
        @echo off
        setlocal
        title Happy-Voucher
        set "HV_LAUNCHER=%~f0"
        set "HV_PACKAGE_SHA256=PACKAGE_DIGEST"
        set "HV_MODE=all"
        if /i "%~1"=="frontend" set "HV_MODE=frontend"
        if /i "%~1"=="check" set "HV_MODE=check"
        if /i "%~1"=="extract" set "HV_MODE=extract"
        "%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "$lines=[IO.File]::ReadAllLines($env:HV_LAUNCHER); $a=[Array]::IndexOf($lines,'# HAPPY_VOUCHER_POWERSHELL'); $b=[Array]::IndexOf($lines,'# HAPPY_VOUCHER_PACKAGE'); if($a -lt 0 -or $b -le $a){throw 'Uszkodzona paczka'}; $code=$lines[($a+1)..($b-1)] -join [Environment]::NewLine; & ([scriptblock]::Create($code)) -Mode $env:HV_MODE"
        set "HV_EXIT_CODE=%errorlevel%"
        echo.
        if not "%HV_EXIT_CODE%"=="0" echo Nie udalo sie ukonczyc uruchomienia. Powod widoczny jest powyzej.
        if not defined HV_NO_PAUSE pause
        exit /b %HV_EXIT_CODE%
        # HAPPY_VOUCHER_POWERSHELL
    ''').lstrip().replace("PACKAGE_DIGEST", digest)
    bootstrap = (ROOT / "scripts/portable-bootstrap.ps1").read_text(encoding="utf-8-sig").replace("\r\n", "\n")
    encoded = "\n".join(textwrap.wrap(base64.b64encode(payload).decode("ascii"), 120))
    contents = header + bootstrap.rstrip() + "\n# HAPPY_VOUCHER_PACKAGE\n" + encoded + "\n"
    OUTPUT.write_bytes(contents.replace("\n", "\r\n").encode("utf-8"))
    # Reopen the exact bytes that a recipient gets and verify the embedded ZIP.
    saved = OUTPUT.read_text(encoding="utf-8")
    recovered = base64.b64decode(saved.split("\n# HAPPY_VOUCHER_PACKAGE\n", 1)[1])
    assert hashlib.sha256(recovered).hexdigest() == digest
    with zipfile.ZipFile(io.BytesIO(recovered)) as package:
        assert package.testzip() is None
        assert {"web/package.json", "web/package-lock.json", "web/src/data/seed.ts", "api/go.mod", "api/cmd/server/main.go", "start.ps1"}.issubset(package.namelist())
        assert not any("node_modules/" in name or name.endswith(".env.local") for name in package.namelist())
    print(f"Created {OUTPUT.name}: {len(files)} files, {OUTPUT.stat().st_size:,} bytes, SHA256 ZIP {digest}")


if __name__ == "__main__":
    main()
