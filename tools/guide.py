"""Make the printable, script-free guide from the same manual shipped with the plugin."""
import base64
import html
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
NAV = [
    ("start", "安装与试用"), ("google", "Google 原生"), ("chat", "Plus / Pro"),
    ("mix", "多种服务"), ("api", "国产与自建 API"), ("context", "强度与上下文"),
    ("check", "实际验收"), ("faq", "常见问题"), ("maintain", "安装维护"),
    ("body", "Body 示例"), ("undo", "故障与恢复")
]


def inline(value):
    value = html.escape(value)
    value = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', value)
    value = re.sub(r'`([^`]+)`', r'<code>\1</code>', value)

    def link(match):
        label, href = match.groups()
        if href.startswith('https://'):
            return f'<a href="{href}" rel="noopener noreferrer">{label}</a>'
        # This file can be copied away from its accompanying ZIP.
        return f'{label}（包内 <code>{href}</code>）'
    return re.sub(r'\[([^\]]+)\]\(([^)]+)\)', link, value)


def prose(md):
    parts = []
    for para in md.strip().split('\n\n'):
        if para.startswith('| '):
            rows = [[inline(c.strip()) for c in line.strip('|').split('|')] for line in para.splitlines()]
            if len(rows) < 3 or any(len(r) != len(rows[0]) for r in rows):
                raise ValueError("Invalid guide table")
            head = ''.join(f'<th scope="col">{c}</th>' for c in rows[0])
            body = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows[2:])
            parts.append(f'<div class="table" tabindex="0"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>')
        elif para.startswith(('- ', '1. ')):
            tag = 'ul' if para.startswith('- ') else 'ol'
            bullets = [inline(re.sub(r'^(?:-|\d+\.) ', '', v)) for v in para.splitlines()]
            parts.append(f'<{tag}>' + ''.join(f'<li>{x}</li>' for x in bullets) + f'</{tag}>')
        elif para.startswith('> '):
            parts.append('<blockquote>' + inline(para[2:]) + '</blockquote>')
        else:
            parts.append('<p>' + inline(para) + '</p>')
    return '\n'.join(parts)


def guide():
    title, *groups = (ROOT/'plugin/README.md').read_text('utf8').split('\n## ')
    if len(groups) != len(NAV):
        raise ValueError("Update guide anchors for new sections")
    version = html.escape(json.loads((ROOT/'plugin/plugin.json').read_bytes())['version'])
    logo = base64.b64encode((ROOT/'plugin/assets/logo.svg').read_bytes()).decode()
    screenshot = base64.b64encode((ROOT/'docs/images/mixed.png').read_bytes()).decode()
    contents = ''.join(f'<a href="#{key}">{caption}</a>' for key, caption in NAV)
    hints = ["只用现有 Google 账号", "想把订阅用在合适的任务上",
             "DeepSeek、Plus、AI Pro 搭配", "千问、智谱、Kimi 或团队网关"]
    cards = ''.join(f'<a href="#{key}"><b>{caption} <i>↘</i></b><span>{hint}</span></a>'
                    for (key, caption), hint in zip(NAV[1:5], hints))
    sections = []
    for n, ((key, _), group) in enumerate(zip(NAV, groups), 1):
        heading, body = group.split('\n', 1)
        figure = ''
        if key == "mix":
            figure = f'<details><summary>看图找入口 · 多种服务</summary><figure><img src="data:image/png;base64,{screenshot}" alt="在我的模型中选择多种服务，思考为 Google 原生，工作为自定义 API"><figcaption>离线演示使用 Example Model。正式版请核对自己的服务名称与模型 ID。</figcaption></figure></details>'
        sections.append(f'<section id="{key}"><div class="num">{n:02d}</div><h2>{inline(heading)}</h2>{prose(body)}{figure}<a class="top" href="#choose">返回选择 ↑</a></section>')
    first, more = title.split('\n', 1)
    license_text = (ROOT / 'LICENSE').read_text('utf8').strip()
    page = f"""<!doctype html>
<!-- Original project code and documentation only. The Hajimi artwork is excluded.
{html.escape(license_text, quote=False)}
-->
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<title>哈gemin 编排器 · 介绍与使用指南</title><style>{STYLE}</style></head>
<body><div class="page"><header><div class="mark"><img alt="" src="data:image/svg+xml;base64,{logo}" width="45" height="45">
<div><h1>{inline(first[2:])}</h1><small>Google Antigravity · Windows x64 · v{version}</small></div></div>
<div class="lead">{prose(more)}</div></header>
<div id="choose"><div class="bar"><h2>按手头的服务，选一个起点</h2><a href="#start">先看安装步骤 →</a></div>
<div class="cards">{cards}</div></div>
<div class="layout"><nav aria-label="指南目录"><b>使用指南</b>{contents}</nav><main>{''.join(sections)}</main></div></div></body></html>
"""
    return page.encode('utf8')


STYLE = """
:root{color-scheme:dark;--bg:#0d0e13;--pane:#15171f;--line:#2a303e;--text:#d4ddeb;--title:#f5f7ff;--dim:#a3b2c9;--link:#a4cbff;--soft:#1a2230;--prism:#c6b3ff}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse 70% 430px at 85% -50px,#46408040,transparent),var(--bg);color:var(--text);font:15px/1.85 'Segoe UI','Microsoft YaHei UI',sans-serif;overflow-wrap:anywhere}
.page{max-width:1080px;margin:auto;padding:34px clamp(15px,4vw,38px) 64px}a{color:var(--link);text-underline-offset:4px;text-decoration-thickness:1px}
a:focus-visible,summary:focus-visible{outline:2px solid var(--prism);outline-offset:4px}h1,h2,strong,b{color:var(--title)}h1,h2,p{margin:0}h1{font-size:22px;line-height:1.25}h2{font-size:21px;line-height:1.45}small{font-size:12px;color:var(--dim)}
.mark,.bar{display:flex;gap:14px;align-items:center}.mark{padding-bottom:18px;border-bottom:1px solid var(--line)}.bar{justify-content:space-between;flex-wrap:wrap;margin-bottom:14px}.bar h2{font-size:17px}
.lead{max-width:850px}.lead p:first-child{font-size:clamp(22px,3.4vw,32px);line-height:1.38;letter-spacing:-.025em;margin:25px 0 10px}
p{margin:12px 0}.lead p{margin:9px 0}.lead strong{color:var(--link)}
#choose{padding:28px 0 35px}.cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.cards a{background:linear-gradient(115deg,#638fff12,transparent,#c8a2ff0d),var(--pane);padding:16px;border:1px solid var(--line);border-radius:15px;text-decoration:none}
.cards a:hover,.cards a:focus{border-color:var(--link)}.cards b{font-size:16px;display:flex;justify-content:space-between;gap:6px}.cards i{font-style:normal;color:var(--prism)}.cards span{display:block;color:var(--dim);font-size:13px;margin-top:4px}
.layout{display:grid;grid-template-columns:172px minmax(0,1fr);gap:34px}nav{position:sticky;top:16px;align-self:start;max-height:92vh;overflow:auto;padding-top:15px;font-size:14px}nav a{display:block;color:var(--dim);text-decoration:none;margin:6px 0}nav a:hover{color:var(--link)}
section{padding:24px 0 28px;border-top:1px solid var(--line);scroll-margin-top:8px}section:target{border-color:var(--link)}.num{font-size:12px;letter-spacing:1px;font-weight:bold;color:var(--prism);margin-bottom:4px}
ul,ol{padding-left:1.45em}li{margin:8px 0}li::marker{color:var(--link)}blockquote,details{padding:14px 18px;background:var(--soft);border-radius:12px;margin:15px 0}
summary{color:var(--link);cursor:pointer}figure{margin:16px 0 0}figure img{width:100%;border-radius:10px}figcaption,.top{font-size:13px;color:var(--dim)}code{font-size:.91em;color:var(--link);font-family:Consolas,monospace}
.table{margin:18px 0;overflow:auto;border:1px solid var(--line);border-radius:12px}table{border-collapse:collapse;width:100%;font-size:14px;line-height:1.65}th,td{padding:11px 12px;text-align:left;vertical-align:top}th{background:var(--soft);color:var(--title)}td{border-top:1px solid var(--line)}td:first-child{min-width:7em;font-weight:550}th{min-width:5em}
@media(max-width:820px){.cards{grid-template-columns:repeat(2,minmax(0,1fr))}.layout{display:block}nav{display:flex;flex-wrap:wrap;gap:6px 14px;position:static;max-height:none;padding:0 0 20px}nav a{margin:0}}
@media(max-width:500px){.page{padding-top:19px}.cards{gap:8px}.cards a{padding:10px}.cards b{font-size:14px}.cards span{font-size:12px;line-height:1.6}.bar{gap:3px}h2{font-size:19px}td,th{padding:8px;font-size:13px}}
@media(max-width:340px){.cards{grid-template-columns:1fr}}
@media print{*{color:black!important;background:white!important}.page{padding:0}.layout{display:block}.top,nav,#choose,details{display:none}h2,.num{break-after:avoid}tr{break-inside:avoid}body{font-size:11pt}}
"""

if __name__ == '__main__':
    (ROOT/'dist').mkdir(exist_ok=True)
    (ROOT/'dist/guide.html').write_bytes(guide())
