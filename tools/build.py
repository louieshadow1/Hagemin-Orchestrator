"""Package the Windows sidecar. No network or user settings required."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess
import tempfile
import zipfile
from guide import guide

ROOT = Path(__file__).resolve().parents[1]
PROJECT_NOTICES = ('LICENSE', 'RIGHTS.md')
SOURCES = (
    'README.md', 'plugin.json', 'assets/logo.svg',
    'app/actions.mjs', 'app/catalog.mjs', 'app/console.mjs', 'app/desktop.mjs',
    'app/gateway.mjs', 'app/install.mjs', 'app/presets_engine.mjs',
    'app/providers.mjs', 'app/template.mjs',
    'examples/04.settings.json', 'examples/06.settings.json', 'examples/body.json',
    'licenses/node-LICENSE.txt', 'licenses/agy-byom-LICENSE.txt',
    'licenses/agy-byom-NOTICES.txt', 'skills/orchestrator-routing/SKILL.md',
    '安装到反重力.cmd', '带路由打开反重力.cmd',
    *('sidecars/orchestrator_router/' + name for name in
      ('main.mjs', 'ui.css', 'ui.html', 'ui.js', 'sidecar.json')),
)
PINS = {
    'node.exe': 'ba4e6d110e8c1592a1ecd390f6b05f3da124b13871a5be62b341a07a853c6c32',
    'agy-byom.exe': 'e6d7a80f77ab76c8e6ee80cfa7cc7c720c070fcc9a934ac07bf49e91ffa61f12',
    'Host.exe': '5710b07bf73fa20d93a1b438e38f1b3c47f7bd8bde9fc8528a502cf4e641e493',
}


def checked(folder, name):
    src = folder / name
    if not src.is_file():
        raise SystemExit(f'Missing {src}. See BUILD.md for the pinned inputs.')
    data = src.read_bytes()
    if sha256(data).hexdigest() != PINS[name]:
        raise SystemExit(f'Unexpected SHA-256 for {name}. Check provenance and version.')
    return data


def compile_host():
    if os.name != 'nt':
        raise SystemExit('Building Host.cs requires Windows. See BUILD.md.')
    compiler = Path(os.environ['WINDIR']) / 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
    if not compiler.is_file():
        raise SystemExit('Missing .NET Framework x64 C# compiler. See BUILD.md.')
    with tempfile.TemporaryDirectory(dir=ROOT / 'dist') as tmp:
        out = Path(tmp) / 'Host.exe'
        subprocess.run([str(compiler), '/nologo', '/noconfig', '/r:System.dll',
                        '/codepage:65001', '/platform:x64', '/target:winexe',
                        '/optimize+', '/debug-', '/out:' + str(out),
                        str(ROOT / 'native/Host.cs')], check=True, cwd=tmp)
        return out.read_bytes()


def write_zip(target, prefix, files):
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as d:
        temp = Path(d) / 'output.zip'
        with zipfile.ZipFile(temp, 'w') as z:
            for name, data in sorted(files.items()):
                entry = zipfile.ZipInfo(prefix + '/' + name, (2026, 12, 28, 0, 0, 0))
                entry.create_system = 0
                entry.external_attr = 32
                z.writestr(entry, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=6)
        with zipfile.ZipFile(temp) as z:
            for name, data in files.items():
                if z.read(prefix + '/' + name) != data:
                    raise ValueError(name)
        temp.replace(target)
    digest = sha256(target.read_bytes()).hexdigest()
    target.with_suffix('.zip.sha256').write_bytes(f'{digest}  {target.name}\n'.encode())
    print(target.name, len(files), 'entries', digest)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--runtime-dir', type=Path, default=ROOT / '.cache/runtime')
    parser.add_argument('--reuse-host', action='store_true',
                        help='Use the pinned original 2.0.0 Host.exe when rebuilding a community release.')
    args = parser.parse_args()
    files = {'使用指南.html': guide()}
    for name in PROJECT_NOTICES:
        path = ROOT / name
        if path.is_symlink() or not path.is_file():
            raise SystemExit(f'Missing or invalid release notice {name}')
        files[name] = path.read_bytes()
    for name in SOURCES:
        path = ROOT / 'plugin' / name
        if not path.is_file() or path.is_symlink() or not path.resolve().is_relative_to(ROOT / 'plugin'):
            raise SystemExit(f'Invalid source file {name}')
        files[name] = path.read_bytes()
    for name in ('node.exe', 'agy-byom.exe'):
        files['runtime/' + name] = checked(args.runtime_dir, name)
    out = ROOT / 'dist'
    out.mkdir(exist_ok=True)
    files['runtime/Host.exe'] = checked(args.runtime_dir, 'Host.exe') if args.reuse_host else compile_host()
    files['SHA256SUMS.txt'] = ''.join(sha256(data).hexdigest() + '  ' + name + '\n'
                                     for name, data in sorted(files.items())).encode()
    version = json.loads(files['plugin.json'])['version']
    if len(version.split('.')) != 3 or not all(x.isdecimal() for x in version.split('.')):
        raise ValueError('Expected a numeric major.minor.patch version')
    suffix = 'repack' if args.reuse_host else 'local'
    write_zip(out / f'Hagemin-Orchestrator-{version}-win-x64-{suffix}.zip',
              'orchestrator-router', files)


if __name__ == '__main__':
    main()
