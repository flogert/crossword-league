// Standalone build for local play, without a web server.
const fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
const image=fs.readFileSync('assets/realms.webp').toString('base64');
const css=read('style.css').replace('assets/realms.webp','data:image/webp;base64,'+image);
const page=read('index.html').replace(/<link rel="stylesheet".*?>/,()=>'<style>'+css+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,path)=>'<script>'+read(path)+'</script>');
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/Crossword-League.html',page);
