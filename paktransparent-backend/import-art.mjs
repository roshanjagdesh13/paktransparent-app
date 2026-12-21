// Extract only the four locally supplied PNG illustrations, never HTML or scripts.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const name='stitch_pakistan_transparent_ui_ux_design';
const root=new URL('../'+name+'/'+name+'/',import.meta.url);
for(const id of ['01','02','03','04']){
  const dir=readdirSync(root).find(d=>d.startsWith(id+'_'));
  const html=readFileSync(new URL(dir+'/code.html',root),'utf8');
  const src=html.match(/<img src="data:image\/png;base64,([A-Za-z0-9+/=]+)"/)?.[1];
  if(!src) throw Error('Expected an embedded PNG in '+dir);
  const png=Buffer.from(src,'base64');
  if(png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||png.length>8000000) throw Error('Unexpected image');
  writeFileSync(new URL('../paktransparent_flutter/assets/images/stitch-'+id+'.png',import.meta.url),png);
}
