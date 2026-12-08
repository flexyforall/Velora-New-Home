import re,os,shutil,glob
RASTER=[os.path.basename(p)[:-5] for p in glob.glob('raster/*.webp')]
S='src'; D='..'   # builds the site into the repo root
os.makedirs(D,exist_ok=True)
h=open(f'{S}/index.html').read()
tpl=open(f'{S}/templates.html').read()
# fundraising bars (online, offline) from Figma
bars=[(17.117,3.95),(20.079,2.963),(15.8,4.938),(23.042,2.633),(21.396,3.621),(19.421,4.608),(23.7,3.292),(22.383,5.267),(25.017,2.963),(21.067,4.279),(26.992,3.95),(26.004,5.925),(29.625,4.608),(37.854,7.242),(32.258,5.267),(28.308,4.938),(33.575,6.254),(141.542,29.625),(52.667,8.558),(40.817,6.583),(35.55,5.925),(38.842,6.912),(33.246,5.596),(41.475,7.9),(36.867,6.254),(44.108,7.571),(39.829,6.583),(45.754,8.558),(42.133,7.242),(47.729,8.229)]
bh=''.join(f'<span class="day"><i class="on" style="height:{a}px"></i><i class="off" style="height:{b}px"></i></span>' for a,b in bars)
rows=[('EJ','Emily Johnson','Monthly giving','Dec 13','$50'),('MB','Michael Brown','Gala night','Dec 12','$75'),('SM','Sarah Miller','Year-end appeal','Dec 12','$25'),('DW','David Wilson','General fund','Dec 11','$500'),('JD','Jessica Davis','Year-end appeal','Dec 11','$40'),('DM','Daniel Moore','Monthly giving','Dec 10','$150'),('OC','Olivia Clark','Gala night','Dec 10','$20'),('RL','Ryan Lewis','Year-end appeal','Dec 9','$250')]
rh=''.join(f'<div class="tr-row"><span class="c-d"><span class="av">{a}</span><b>{n}</b></span><span class="c-c">{c}</span><span class="c-t">{d}</span><b class="c-a">{m}</b></div>' for a,n,c,d,m in rows)
logos=[('logo_1067',108.319,57.77),('logo_1060',142.957,76.244),('logo_1061',91.595,48.851),('logo_1062',129.437,68.425),('logo_1064',98.83,52.709),('logo_1066',147.459,65.781)]
lh=''.join(f'<div class="logo-slot"><img src="assets/{f}.png" width="{w}" height="{hh}" alt="" style="width:{w}px;height:{hh}px"></div>' for f,w,hh in logos)
crm=[14.167]*4+[34]+[14.167]*6+[19.833]
ch=''.join(f'<i style="height:{x}px{";background:#8551cf" if i==11 else ""}"></i>' for i,x in enumerate(crm))
def inl(m):
    s=open(f'assets/{m.group(1)}').read()
    s=s.replace('preserveAspectRatio="none" ','').replace(' style="display: block;"','')
    s=re.sub(r'<path id="Vector 9\d"','<path data-flow',s)
    # extend the lines past the left edge of the 1440 frame (wide screens)
    s=re.sub(r' d="M([\d.]+) ([\d.e-]+)L',lambda mm:f' d="M{mm.group(1)} -900L{mm.group(1)} {mm.group(2)}L',s,count=1)
    # flowing white gradient ("snake")

    if 'pr_Line' in m.group(1):
        s=s.replace(' clip-path="url(#clip0_0_50)"','').replace('x1="-336" y1="10.25" x2="1104"','x1="10" y1="10.25" x2="2600"')

    dur={'pr_Vector90.svg':'9','pr_Vector91.svg':'11','pr_Vector92.svg':'10','pr_Vector93.svg':'12.5'}.get(m.group(1),'9')
    s=s.replace('DURs',dur+'s')
    g=re.search(r'y1="([\d.-]+)" x2="[\d.-]+" y2="([\d.-]+)"',s)
    if g: s=s.replace('PERIOD',str(round(float(g.group(1))-float(g.group(2)),3)))
    if 'Vector9' in m.group(1): return '<div class="vec-r">'+s+'</div>'
    return s
h=re.sub(r'\{\{svg:([^}]+)\}\}',inl,h)
tpl=tpl.replace('{{crmbars}}',ch)
h=h.replace('{{sprite}}',open('sprite.txt').read()).replace('{{bars}}',bh).replace('{{dmrows}}',rh).replace('{{logos}}',lh).replace('{{templates}}',tpl)
for r in RASTER: h=h.replace(f'assets/{r}.svg',f'assets/{r}.webp')
assert '{{' not in h, re.findall(r'\{\{[^}]+\}\}',h)
open(f'{D}/index.html','w').write(h)
import base64
css=open(f'{S}/styles.css').read()
for fn in ['manrope','newsreader-italic']:
    b=base64.b64encode(open(f'fonts/{fn}.woff2','rb').read()).decode()
    css=css.replace(f'url(fonts/{fn}.woff2)',f'url(data:font/woff2;base64,{b})')
open(f'{D}/styles.css','w').write(css)
shutil.copy(f'{S}/main.js',f'{D}/main.js')
for d in ['assets']:
    if os.path.exists(f'{D}/{d}'): shutil.rmtree(f'{D}/{d}')
    shutil.copytree(d,f'{D}/{d}')

for p in glob.glob('raster/*.webp'): shutil.copy(p,f'{D}/assets/')
print('ok',len(h))

# keep only the assets the page uses
used=open(f'{D}/index.html').read()+open(f'{D}/styles.css').read()+open(f'{D}/main.js').read()
for f in os.listdir(f'{D}/assets'):
    if f not in used: os.remove(f'{D}/assets/{f}')
