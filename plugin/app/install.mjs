import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import {fileURLToPath} from "node:url";
import {createHash,randomUUID} from "node:crypto";

const src=fileURLToPath(new URL("../",import.meta.url));
const config=path.join(os.homedir(),".gemini","config");
const target=path.join(config,"plugins","orchestrator-router");
const known=new Map([
  ["0a87aa7376eec1f36fa54f07ee1254ee05586270a96b02f9d4ca3398084c414b","1.2.0"],
  ["1deb6fcec23c0a742b3cdb8ee49555857760474f495d6e687553c6277f737966","2.0.0"],
  ["74c73a12a9e8842ebddcab32c6f9b52807abcc5bf4be60048c7de7d300938777","2.1.0"],
  ["536cc8529c36c343b6cc6b3e8c25aaa7d319cdfcc02fe0d7567d81ab66b52b1b","2.2.0"],
  ["2209ee3c163a56acbd6669a4e1841a5e5d35cb6be861baacdab43ef9078b9f8a","2.3.0"],
  ["96a011103466716d48a87e2e017d7520732975a6360884d75cfebce0f2a4a91e","2.3.2"]
]);
const digest=f=>createHash("sha256").update(fs.readFileSync(f)).digest("hex");
function verify(base){
  const manifest="SHA256SUMS.txt",file=path.join(base,manifest);
  if(fs.lstatSync(base).isSymbolicLink()||!fs.lstatSync(file).isFile())throw Error("目录或清单异常。");
  const m=new Map([[manifest,digest(file)]]);
  for(const line of fs.readFileSync(file,"utf8").trimEnd().split(/\r?\n/)){
    const pair=/^([a-f0-9]{64})  ([^\\:]+)$/.exec(line);
    if(!pair||pair[2].split("/").some(k=>!k||k==="."||k==="..")||m.has(pair[2]))throw Error("安装清单格式异常。");
    m.set(pair[2],pair[1]);
  }
  function check(d){
    for(const e of fs.readdirSync(d,{withFileTypes:true})){
      const f=path.join(d,e.name);
      if(e.isSymbolicLink())throw Error("目标目录存在链接，已停止。");
      if(e.isDirectory()){check(f);continue}
      const name=path.relative(base,f).replaceAll("\\","/");
      if(!e.isFile()||!m.has(name))throw Error("发现用户添加的文件，请先备份，未覆盖。");
    }
  }
  check(base);
  for(const [k,h] of m){
    const location=path.join(base,k);
    if(!fs.lstatSync(location).isFile()||digest(location)!==h)throw Error("有文件发生变动，未覆盖。请核验完整安装包。");
  }
  return m;
}
function transfer(from,to,files){
  fs.mkdirSync(to,{recursive:false});
  for(const k of files.keys()){
    const f=path.join(to,k);
    fs.mkdirSync(path.dirname(f),{recursive:true});
    fs.copyFileSync(path.join(from,k),f,fs.constants.COPYFILE_EXCL);
  }
  verify(to);
}
function replace(from,to,k,expected){
  const dest=path.join(to,k);
  const temp=path.join(config,"router-stage-"+randomUUID()+".tmp");
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.copyFileSync(path.join(from,k),temp,fs.constants.COPYFILE_EXCL);
  if(digest(temp)!==digest(path.join(from,k))||(fs.existsSync(dest)?digest(dest):undefined)!==expected)
    throw Error("文件发生并发修改，已停止。");
  fs.renameSync(temp,dest);
}
function install(){
  if(!fs.existsSync(path.join(config,"node_modules","sidecar_sdk","index.mjs")))throw Error("请先安装并打开支持 Sidecar 的 Antigravity 桌面版。");
  const files=verify(src),manifest="SHA256SUMS.txt";
  const parent=path.dirname(target);
  fs.mkdirSync(parent,{recursive:true});
  if(fs.lstatSync(parent).isSymbolicLink())throw Error("请先检查插件目录链接。");
  if(!fs.existsSync(target)){
    const staging=path.join(config,"router-install-"+randomUUID());
    transfer(src,staging,files);
    if(fs.existsSync(target))throw Error("安装位置已变化，已停止。");
    fs.renameSync(staging,target);
    console.log("已安装「哈gemin 编排器」2.3.3。");return;
  }
  const old=verify(target);
  if(old.get(manifest)===files.get(manifest)){console.log("已经是同一版本，所有文件校验通过。");return}
  const version=known.get(old.get(manifest));
  if(!version||[...old.keys()].some(k=>!files.has(k)))throw Error("同名插件与已知原版不匹配，请先核对。已保留原件。");
  const copy=path.join(config,"orchestrator-router-backups",version+"-"+randomUUID());
  fs.mkdirSync(path.dirname(copy),{recursive:true});
  transfer(target,copy,old);
  console.log(version+" 备份 "+copy);
  const changed=[...files.keys()].filter(k=>old.get(k)!==files.get(k));
  const priority=k=>k===manifest?4:k.endsWith("sidecar.json")?3:k==="plugin.json"?2:k.endsWith("/main.mjs")?1:0;
  changed.sort((a,b)=>priority(a)-priority(b));
  const written=[];
  try{
    for(const k of changed){replace(src,target,k,old.get(k));written.push(k)}
    verify(target);
  }catch{
    try{
      for(const k of written.reverse()){
        if(old.has(k))replace(copy,target,k,files.get(k));
        else if(digest(path.join(target,k))===files.get(k))fs.unlinkSync(path.join(target,k));
      }
      verify(target);
    }catch{throw Error("升级中断，发现后续改动。请先检查备份与插件目录。")}
    throw Error("升级未完成，已核对旧版本。请保存工作并退出客户端后重试。");
  }
  console.log("已从 "+version+" 升级到 2.3.3，保留模型与账号设置。");
}
try{
  install();
  console.log("打开 Antigravity → 插件 → 已安装 → 哈gemin 编排器。若仍显示旧界面，保存任务后重开客户端。");
}catch(e){console.error(e.code?"安装未完成，请检查文件、访问权限与客户端占用。":e.message);process.exitCode=1}
