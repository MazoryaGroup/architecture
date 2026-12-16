import {existsSync,readFileSync,copyFileSync,mkdirSync,readdirSync} from "node:fs";
import {resolve,dirname,join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
const src=dirname(fileURLToPath(import.meta.url));
const root=resolve(process.argv[2]||".");
if(src===root)throw Error("Keep the extracted package in its own folder.");
const assets="public/images/asma-journal";
const files=["pages/Blog.js","css/blog.css",...readdirSync(join(src,assets)).map(n=>assets+"/"+n)];
for(const f of ["code/language.js","lang/fa.json","lang/en.json","pages/Blog.js","css/blog.css"]){
 if(!existsSync(join(root,f)))throw Error("Check project root. Missing "+f);
}
const changes=files.filter(f=>!existsSync(join(root,f))||!readFileSync(join(root,f)).equals(readFileSync(join(src,f))));
const backup=join(root,".asma-backups","journal-"+Date.now());
for(const f of [...changes,"lang/fa.json","lang/en.json"]){
 if(!existsSync(join(root,f)))continue;
 mkdirSync(dirname(join(backup,f)),{recursive:true});
 copyFileSync(join(root,f),join(backup,f));
}
import {merge} from "./merge-journal.mjs";
merge(pathToFileURL(join(root,"merge-journal.mjs")));
for(const f of changes){
 mkdirSync(dirname(join(root,f)),{recursive:true});
 copyFileSync(join(src,f),join(root,f));
}
console.log("Journal installed. Backup:",backup);
