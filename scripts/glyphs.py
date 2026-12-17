"""Rebuilds server/glyphs.json. Run from the repo root: python3 scripts/glyphs.py (needs playwright)."""
import base64,glob,json
from playwright.sync_api import sync_playwright
def f(pat): return base64.b64encode(open(glob.glob('./node_modules/@fontsource/'+pat)[0],'rb').read()).decode()
D=f('young-serif/files/young-serif-latin-400-normal.woff2'); B=f('figtree/files/figtree-latin-500-normal.woff2')
chars=''.join(map(chr,range(32,127)))+''.join(map(chr,range(0xC0,0x100)))+'’‘“”…–—'
js='''async ({chars,fonts})=>{const out={};for(const [key,fam,size] of fonts){await document.fonts.load(size+'px '+fam);
const g={};for(const ch of chars){const c=document.createElement('canvas');const x=c.getContext('2d');x.font=size+'px '+fam;
const m=x.measureText(ch);const l=Math.ceil(m.actualBoundingBoxLeft),r=Math.ceil(m.actualBoundingBoxRight),a=Math.ceil(m.actualBoundingBoxAscent),d=Math.ceil(m.actualBoundingBoxDescent);
const w=Math.max(0,l+r),h=Math.max(0,a+d);let data='';if(w&&h){c.width=w;c.height=h;x.font=size+'px '+fam;x.fillText(ch,l,a);
const p=x.getImageData(0,0,w,h).data;const b=[];for(let i=0;i<w*h;i+=2){const hi=Math.round(p[i*4+3]/17),lo=i+1<w*h?Math.round(p[i*4+7]/17):0;b.push(String.fromCharCode(hi<<4|lo));}data=btoa(b.join(''));}
g[ch]=[Math.round(m.width*10)/10,-l,-a,w,h,data];}out[key]={size,g};}return out}'''
with sync_playwright() as p:
    pg=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']).new_page()
    pg.set_content(f"<style>@font-face{{font-family:D;src:url(data:font/woff2;base64,{D})}}@font-face{{font-family:B;src:url(data:font/woff2;base64,{B})}}</style>")
    out=pg.evaluate(js,{'chars':chars,'fonts':[['big','D',64],['small','D',44],['mid','D',34],['body','B',34],['tiny','B',19],['micro','B',14]]})
open('./server/glyphs.json','w').write(json.dumps(out,ensure_ascii=False,separators=(',',':')))
