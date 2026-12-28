"""Build a portable source review bundle from explicitly selected local inputs."""
import json
import re
import subprocess
from hashlib import sha256
from build import ROOT, SOURCES, write_zip
from guide import guide

EXTRAS = (
    '.gitattributes', '.gitignore', 'README.md', 'README.en.md', 'BUILD.md',
    'CONTRIBUTING.md', 'SECURITY.md', 'THIRD_PARTY.md', 'RIGHTS.md',
    '.github/ISSUE_TEMPLATE/01-help.yml', '.github/ISSUE_TEMPLATE/02-compatibility.yml',
    '.github/ISSUE_TEMPLATE/03-idea.yml',
    'tools/source.py', 'tools/build.py', 'tools/demo.mjs', 'tools/simulator.js',
    'native/Host.cs', 'test/smoke.mjs', 'test/demo.mjs',
    'examples/04-codex-go.json', 'examples/05-native.json', 'examples/06-codex.json',
    'docs/guide.md', 'docs/images/logo.svg', 'docs/images/hajimi.jpg', 'docs/images/services.png',
    'docs/images/profiles.png', 'docs/images/roles.png', 'docs/images/review.png',
    'docs/images/mixed.png', 'tools/guide.py',
    'bench/README.md', 'bench/measurements.json', 'bench/grade.py', 'bench/replay.py',
    'bench/coverage.txt', 'bench/path.txt', 'bench/answers/coverage-astra.txt',
    'bench/answers/coverage-sol.sql', 'bench/answers/path-astra.txt', 'bench/answers/path-sol.sql',
)
SENSITIVE = re.compile(
    rb'(?i)(?:[a-z]:[\\/](?:Users|Documents and Settings)[\\/]|[/]home[/][^/ ]+/|'
    rb'-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----|\bsk-[a-zA-Z0-9_-]{20,}|'
    rb'\bgh[pousr]_[a-z0-9]{24,}|github_pat_[A-Za-z0-9_]{20,}|'
    rb'\bAIza[0-9a-z_-]{35}|Authorization:\s*Bearer\s+[a-z0-9._-]{16,})'
)


def portable(name):
    path = ROOT / name
    if path.is_symlink() or not path.resolve().is_relative_to(ROOT) or not path.is_file():
        raise ValueError(f'Unsafe or missing source file {name}')
    data = path.read_bytes()
    if path.suffix not in ('.png', '.jpg'):
        data.decode('utf-8')
        if b'\0' in data or SENSITIVE.search(data):
            raise ValueError(f'Review possible private data in {name}')
    return data


def main():
    subprocess.run(['node', 'tools/demo.mjs'], cwd=ROOT, check=True)
    files = {'plugin/' + name: portable('plugin/' + name) for name in SOURCES}
    files.update({name: portable(name) for name in EXTRAS})
    if (ROOT / 'LICENSE').exists():
        files['LICENSE'] = portable('LICENSE')
    files['demo.html'] = portable('dist/demo.html')
    (ROOT/'dist/guide.html').write_bytes(guide())
    files['guide.html'] = portable('dist/guide.html')
    files['SOURCE-SHA256SUMS.txt'] = ''.join(sha256(v).hexdigest() + '  ' + k + '\n'
                                             for k, v in sorted(files.items())).encode()
    version = json.loads(files['plugin/plugin.json'])['version']
    if not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', version):
        raise ValueError('Check plugin version')
    stem = f'Antigravity-Orchestrator-Router-{version}'
    demo_name = stem + '-offline-demo'
    write_zip(ROOT / 'dist' / (demo_name + '.zip'), demo_name,
              {page: files[page] for page in ('demo.html', 'guide.html')})
    name = stem + '-source'
    write_zip(ROOT / 'dist' / (name + '.zip'), name, files)


if __name__ == '__main__':
    main()
