#!/usr/bin/env python3
"""Build a Windows x64 portable VGC KO Analyzer from an installed WSL project."""
import argparse, hashlib, json, os, re, shutil, subprocess, tempfile, time, urllib.request, zipfile
from pathlib import Path

NODE_INDEX = 'https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt'
LAUNCHER = r'''import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';
const app=fileURLToPath(new URL('./app/',import.meta.url));
const url='http://127.0.0.1:8767';
async function health(){try{const r=await fetch(url+'/api/health',{signal:AbortSignal.timeout(1000)});return r.ok&&(await r.json()).ok===true;}catch{return false;}}
if(await health()){
  console.error('Port 8767 already hosts an analyzer. Close the existing instance before starting this one.');
  process.exit(1);
}
const child=spawn(process.execPath,['server.mjs'],{cwd:app,stdio:'inherit',windowsHide:false});
let ended=false;let exitCode=1;
child.on('error',e=>{console.error(e.message);ended=true;});
child.on('exit',(code,signal)=>{ended=true;exitCode=code??(signal==='SIGINT'?0:1);});
let stopping=false;
function stop(){stopping=true;if(!ended)child.kill();}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
let ready=false;
for(let i=0;i<120&&!ended&&!stopping;i++){if(await health()){ready=true;break;}await sleep(250);}
if(ready&&!ended&&!stopping){
  console.log('Open '+url+' in your browser. Keep this window open.');
  const browser=spawn('explorer.exe',[url],{stdio:'ignore',windowsHide:true,detached:true});
  browser.on('error',()=>console.log('Open the address above manually.'));browser.unref();
  while(!ended&&!stopping)await sleep(250);
}else if(!ended&&!stopping){console.error('Analyzer startup timed out.');stop();process.exitCode=1;}
if(!ended)child.kill();
if(process.exitCode!==1)process.exitCode=stopping?0:exitCode;
'''
BAT = r'''@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
if not exist "node\node.exe" (
  echo Missing Node.js runtime. Extract the entire archive first.
  pause
  exit /b 1
)
"node\node.exe" "launch.mjs"
if errorlevel 1 pause
'''
GUIDE = '''VGC KO Analyzer Windows x64 便携版

1. 将整个压缩包解压到本地文件夹（不要直接在压缩包内启动）。
2. 双击“启动程序.bat”。浏览器自动打开 http://127.0.0.1:8767 。保持启动窗口运行。
3. 关闭启动窗口即可停止本地服务。无需安装 Node.js、WSL、Conda 或 Git。
4. 环境统计更新和在线图标需要联网；预置环境快照可在离线时使用。首次缺少联合统计缓存时，联网上游不可达会影响热门配置完整性。
5. 可选：读取 Showdown 队伍。在 Edge 打开 edge://extensions/（Chrome 使用 chrome://extensions/），开启开发人员模式，选择“加载解压缩的扩展”，选取 app/showdown-bridge 文件夹。保持 Showdown 网页打开。每位使用者读取自己的浏览器队伍。
6. 如系统提示端口 8767 被占用，关闭其他 VGC KO Analyzer 实例后重新启动。程序仅监听本机地址。
7. 当前包适用于 Windows x64（Intel/AMD），不是 Windows ARM 原生版。更新版本时重新解压新的完整便携包。
'''

def run(*args, cwd=None):
    subprocess.run(args, cwd=cwd, check=True)

def download(url, dest):
    # curl honors proxy configuration in WSL; use urllib when curl is unavailable.
    if shutil.which('curl'):
        run('curl','--fail','--location','--retry','2','--connect-timeout','15','--max-time','300','--output',str(dest),url)
    else:
        with urllib.request.urlopen(url,timeout=60) as response, dest.open('wb') as out:
            shutil.copyfileobj(response,out)

def get_runtime(tmp, dest):
    sums=tmp/'SHASUMS256.txt';download(NODE_INDEX,sums)
    matches=re.findall(r'^([a-fA-F0-9]{64})\s+\*?(node-v22\.\d+\.\d+-win-x64\.zip)\s*$',sums.read_text(),re.M)
    if len(matches)!=1: raise RuntimeError('Node.js 官方校验清单中找不到唯一 Windows x64 文件')
    expected,filename=matches[0];version=filename.removeprefix('node-').removesuffix('-win-x64.zip');archive=tmp/filename
    download(f'https://nodejs.org/dist/{version}/{filename}',archive)
    digest=hashlib.sha256()
    with archive.open('rb') as stream:
        for block in iter(lambda: stream.read(1024*1024),b''):digest.update(block)
    actual=digest.hexdigest()
    if actual.lower()!=expected.lower(): raise RuntimeError('Node.js SHA-256 校验失败')
    dest.mkdir()
    with zipfile.ZipFile(archive) as z:
        for name in ('node.exe','LICENSE','README.md'):
            member=f'{filename[:-4]}/{name}'
            if member in z.namelist(): (dest/name).write_bytes(z.read(member))
    exe=dest/'node.exe'
    if not exe.is_file():raise RuntimeError('缺少 Windows Node.exe')
    with exe.open('rb') as f:
        if f.read(2)!=b'MZ':raise RuntimeError('Node.exe 不是 Windows 可执行文件')
    (dest/'VERSION.txt').write_text(f'{version}\n{filename}\nSHA256 {actual}\n',encoding='utf-8')
    return version

def copy_licenses(src,dst):
    for p in src.iterdir():
        if p.is_file() and p.name.lower().startswith(('license','licence','copying','notice','copyright')):
            dst.mkdir(parents=True,exist_ok=True);shutil.copy2(p,dst/p.name)

def copy_runtime_deps(src, dst, roots):
    seen=set()
    def locate(parent, name):
        for p in (parent,*parent.parents):
            if p!=src and src not in p.parents: break
            target=p/'node_modules'/name
            if (target/'package.json').is_file():return target
        return None
    def visit(parent):
        manifest=parent/'package.json'
        if not manifest.is_file():return
        m=json.loads(manifest.read_text(encoding='utf-8'))
        deps={**m.get('dependencies',{}),**m.get('optionalDependencies',{}),**m.get('peerDependencies',{})}
        for name in deps:
            optional=name in m.get('optionalDependencies',{}) or m.get('peerDependenciesMeta',{}).get(name,{}).get('optional',False)
            p=locate(parent,name)
            if p is None:
                if optional:continue
                raise RuntimeError(f'缺少运行依赖 {name}（{parent}），请先恢复原项目依赖')
            if p in seen:continue
            seen.add(p)
            pm=json.loads((p/'package.json').read_text(encoding='utf-8'))
            platforms=pm.get('os',[]);allowed=[v for v in platforms if not v.startswith('!')]
            if '!win32' in platforms or (allowed and 'win32' not in allowed):
                raise RuntimeError(f'运行依赖 {name} 不支持 Windows，需单独适配')
            target=dst/p.relative_to(src)
            shutil.copytree(p,target,dirs_exist_ok=True,ignore=shutil.ignore_patterns('node_modules','.git','.bin'))
            visit(p)
    for r in roots:visit(r)
    native=list(dst.rglob('*.node'))
    if native:raise RuntimeError('发现平台相关原生扩展，需 Windows 版本：'+', '.join(str(p.relative_to(dst)) for p in native[:5]))
    print(f'已复制 {len(seen)} 个运行依赖',flush=True)

def stage_app(src,dst):
    dst.mkdir()
    for p in src.glob('*.mjs'):shutil.copy2(p,dst/p.name)
    for name in ('package.json','package-lock.json','README.md'):
        if (src/name).is_file():shutil.copy2(src/name,dst/name)
    for name in ('public','data','showdown-bridge','test'):
        shutil.copytree(src/name,dst/name)
    engine=Path('vendor/damage-calc-source/calc')
    dist=src/engine/'dist'
    required=[dist/'index.js',dist/'.ko-engine-ref',*(src/'data/locales'/f'{k}.json' for k in ('pokemon','move','item','ability','nature','type'))]
    missing=[str(p) for p in required if not p.is_file()]
    if missing:raise RuntimeError('当前项目缺少已安装引擎/词库：\n'+'\n'.join(missing))
    shutil.copytree(dist,dst/engine/'dist')
    for rel in (engine,engine.parent):
        target=dst/rel;target.mkdir(parents=True,exist_ok=True)
        if (src/rel/'package.json').exists():shutil.copy2(src/rel/'package.json',target/'package.json')
        copy_licenses(src/rel,target)
    loc=src/'vendor/locale-source'
    if loc.is_dir():copy_licenses(loc,dst/'licenses/locale-source')
    copy_runtime_deps(src,dst,[src,src/engine])
    (dst/'cache').mkdir()
    # Include only public usage statistics, never the user's browser/profile/team files.
    for name in ('meta.json','joint-spreads.json'):
        p=src/'cache'/name
        if p.is_file():shutil.copy2(p,dst/'cache'/name)

def verify_app(dst):
    run('node','--test',*map(str,sorted((dst/'test').glob('*.test.mjs'))),cwd=dst)
    run('node','verify.mjs',cwd=dst)
    # Real API smoke test; use isolated port via environment override in staged copy.
    # The project hardcodes 8767, so fail clearly if a running instance already owns it.
    import socket
    with socket.socket() as s:
        try:s.bind(('127.0.0.1',8767))
        except OSError as e:raise RuntimeError('端口 8767 被占用，请停止现有程序后重新打包') from e
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with tempfile.TemporaryFile() as log:
        child=subprocess.Popen(['node','server.mjs'],cwd=dst,stdout=log,stderr=log)
        try:
            for _ in range(100):
                if child.poll() is not None:break
                try:
                    with opener.open('http://127.0.0.1:8767/api/health',timeout=1) as r:health=json.load(r)
                    if health.get('ok') and health.get('regulation')=='M-D':break
                except (OSError,ValueError):pass
                time.sleep(.2)
            else:raise RuntimeError('健康检查超时')
            if child.poll() is not None:
                log.seek(0);raise RuntimeError('后端启动失败：'+log.read().decode(errors='replace'))
            with opener.open('http://127.0.0.1:8767/api/dex',timeout=15) as r:dex=json.load(r)
            assert len(dex['pokemon'])>50 and len(dex['moves'])>100, '图鉴接口数据不完整'
            with opener.open('http://127.0.0.1:8767/',timeout=5) as r:assert r.status==200
            print('真实引擎、图鉴及 HTTP 服务验证通过（WSL）',flush=True)
        finally:
            child.terminate()
            try:child.wait(timeout=5)
            except subprocess.TimeoutExpired:child.kill();child.wait()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--project',type=Path,default=Path.cwd())
    parser.add_argument('--output',type=Path,help='输出 ZIP 文件路径（默认项目同级）')
    args=parser.parse_args();src=args.project.resolve()
    if not (src/'package.json').is_file():raise RuntimeError('请在已安装的 vgc-ko-analyzer 项目目录执行')
    pkg=json.loads((src/'package.json').read_text())
    if pkg.get('name')!='vgc-ko-analyzer':raise RuntimeError('项目目录错误')
    version=pkg['version'];short=version.removesuffix('.0')
    if not re.fullmatch(r'\d+\.\d+(?:\.\d+)?',short):raise RuntimeError('不支持的版本字符串')
    output=(args.output or src.parent/f'VGC-KO-Analyzer-v{short}-Windows-x64.zip').resolve()
    if output.suffix.lower()!='.zip':raise RuntimeError('输出文件须为 ZIP')
    if output.exists():raise RuntimeError(f'输出文件已存在：{output}，请改用 --output 指定新文件')
    if not shutil.which('node'):raise RuntimeError('WSL 中缺少 Node.js，请使用原项目的 conda vgc 环境')
    with tempfile.TemporaryDirectory(prefix='vgc-portable-') as t:
        tmp=Path(t);root=tmp/'VGC KO Analyzer';root.mkdir();app=root/'app'
        print('[1/4] 复制本地项目与真实运行依赖',flush=True);stage_app(src,app)
        print('[2/4] 验证便携包内的独立项目',flush=True);verify_app(app)
        print('[3/4] 下载并校验官方 Windows x64 Node.js',flush=True);v=get_runtime(tmp,root/'node')
        (root/'launch.mjs').write_text(LAUNCHER,encoding='utf-8')
        (root/'启动程序.bat').write_bytes(BAT.replace('\n','\r\n').encode('ascii'))
        (root/'使用说明.txt').write_text(GUIDE,encoding='utf-8-sig')
        print('[4/4] 生成 Windows 便携版 ZIP',flush=True)
        output.parent.mkdir(parents=True,exist_ok=True)
        # Exclusive creation prevents accidental overwrites.
        created=False
        try:
            with zipfile.ZipFile(output,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
                created=True
                for p in sorted(root.rglob('*')):
                    if p.is_file():z.write(p,p.relative_to(root.parent).as_posix())
            with zipfile.ZipFile(output) as z:
                bad=z.testzip()
                if bad:raise RuntimeError(f'ZIP 校验失败：{bad}')
        except BaseException:
            if created and output.exists():output.unlink()
            raise
    print(f'打包完成：{output}\nNode.js {v} | {output.stat().st_size/1024**2:.1f} MiB\n请在原生 Windows 解压并双击启动程序.bat，验证后发送给朋友。')

if __name__=='__main__':
    try:main()
    except (Exception,KeyboardInterrupt) as e:
        print(f'打包失败：{e}',flush=True)
        raise SystemExit(1)
