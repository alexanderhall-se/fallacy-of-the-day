const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
process.chdir(path.join(__dirname, '..'));
const source = fs.readFileSync('source.md', 'utf8');
const entries = source.split(/^## /m).slice(1).map((section, index) => {
  const match = section.match(/^([^\n]+)\n+### Definition\s*\n([\s\S]*?)\n### Example\s*\n([\s\S]*?)\s*$/);
  if (!match) throw Error(`Invalid heading structure in source entry ${index + 1}`);
  const fields = match.slice(1).map(s => s.trim().replace(/\s+/g, ' '));
  if (fields.some(s => !s)) throw Error(`Empty text in source entry ${index + 1}`);
  return fields;
});
if (!entries.length) throw Error('No fallacies found in source.md');
const dest = 'wallpapers';
fs.mkdirSync(dest,{recursive:true});
const W=2880,H=1864;
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
async function text(s,font,color,width=1680,spacing=10){
  const {data,info}=await sharp({text:{text:`<span foreground="${color}" font="${font}">${esc(s)}</span>`,width,rgba:true,dpi:72,spacing}}).png().toBuffer({resolveWithObject:true});
  return {input:data,height:info.height,width:info.width};
}
(async()=>{
 const bg=await sharp('assets/background.png').resize(W,H,{fit:'cover',position:'centre'}).png().toBuffer();
 const audit=[];
 for(let i=0;i<entries.length;i++){
   const [name,def,example]=entries[i];
   const header=await text('Fallacy of the Day','Helvetica Neue 26','#436273');
   const title=await text(name,'Optima Bold 76','#17394a');
   const definition=await text(def,'Helvetica Neue Medium 36','#1c4052',1680,10);
   const body=await text(example,'Helvetica Neue 31','#36566a',1680,9);
   if (title.height > 100) throw Error(`Title too tall: ${name}. Shorten it or adjust the title font size.`);
   const x=600;
   const placements=[{...header,left:x,top:660},{...title,left:x,top:716},{...definition,left:x,top:825},{...body,left:x,top:825+definition.height+34}];
   const bottom=Math.max(...placements.map(p=>p.top+p.height));
   if(bottom>1210) throw Error(`Text too low: ${name}: ${bottom}`);
   const filename=`${String(i+1).padStart(2,'0')}-${name.replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-')}.png`;
   await sharp(bg).composite(placements.map(({input,left,top})=>({input,left,top}))).png().toFile(path.join(dest,filename));
   audit.push({filename,name,definition:def,example,textBounds:{left:x,top:660,right:x+1680,bottom}});
 }
 fs.mkdirSync('build', {recursive:true});
 fs.writeFileSync('build/layout-audit.json',JSON.stringify(audit,null,2));
 const thumbs=[];
 for(let i=0;i<audit.length;i++){
   const buffer=await sharp(path.join(dest,audit[i].filename)).resize(576,373).png().toBuffer();
   thumbs.push({input:buffer,left:(i%4)*600+12,top:Math.floor(i/4)*397+12});
 }
 await sharp({create:{width:2400,height:Math.ceil(audit.length/4)*397,channels:3,background:'#f0f5f7'}}).composite(thumbs).png().toFile('collection-preview.png');
 await sharp(path.join(dest,audit[0].filename)).resize(1440,932).png().toFile('build/wallpaper-preview.png');
 console.log(JSON.stringify({count:audit.length,resolution:[W,H],textBottoms:audit.map(a=>[a.name,a.textBounds.bottom])}));
})().catch(error => { console.error(error.message); process.exitCode = 1; });
