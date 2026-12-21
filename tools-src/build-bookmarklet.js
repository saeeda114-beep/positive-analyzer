/* يبني زر «تعبئة خطة التحسين» (Bookmarklet) في etec-bookmarklet.html من tools-src/etec-filler.js
   التشغيل: npm i terser && node tools-src/build-bookmarklet.js */
const fs=require("fs"), path=require("path"), {minify}=require("terser");
(async()=>{
  const dir=path.join(__dirname,".."), src=fs.readFileSync(path.join(__dirname,"etec-filler.js"),"utf8");
  const r=await minify(src,{compress:true,mangle:true,format:{comments:false}});
  const href="javascript:"+encodeURIComponent(r.code).replace(/'/g,"%27");
  const f=path.join(dir,"etec-bookmarklet.html"); let h=fs.readFileSync(f,"utf8");
  h=h.replace(/(<a id="bm"[^>]*href=")[^"]*(")/,(m,a,b)=>a+href+b);
  fs.writeFileSync(f,h); console.log("bookmarklet:",href.length,"chars");
})();
