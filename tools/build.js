// Une todo en dist/flp-flm.html para usar sin servidor
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(R,f),'utf8');
const html=read('index.html').replace(/<link rel="manifest"[^>]*>/,'').replace(/<link rel="stylesheet"[^>]*>/,()=>`<style>${read('styles.css')}</style>`).replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>`<script>\n${read(f)}\n</script>`);
fs.mkdirSync(path.join(R,'dist'),{recursive:true});fs.writeFileSync(path.join(R,'dist/flp-flm.html'),html);console.log('dist/flp-flm.html',html.length,'bytes');
