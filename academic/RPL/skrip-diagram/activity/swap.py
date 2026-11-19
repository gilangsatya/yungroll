import sys, os, re, shutil, zipfile, json
from lxml import etree
W='http://schemas.openxmlformats.org/wordprocessingml/2006/main'; R='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
WP='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'; A='http://schemas.openxmlformats.org/drawingml/2006/main'
NS={'w':W,'r':R,'wp':WP,'a':A}
SRC,DST,IMG=sys.argv[1:4]
work=DST+'_dir'
if os.path.exists(work): shutil.rmtree(work)
zipfile.ZipFile(SRC).extractall(work)
tree=etree.parse(work+'/word/document.xml'); body=tree.getroot().find('w:body',NS)
rels_p=work+'/word/_rels/document.xml.rels'; rels=etree.parse(rels_p); rr=rels.getroot()
RN='http://schemas.openxmlformats.org/package/2006/relationships'
def txt(c): return ''.join(c.itertext())
def sty(c):
    s=c.find('w:pPr/w:pStyle',NS); return s.get('{%s}val'%W) if s is not None else ''
codes=['P-001','P-002','P-003','P-004','P-005','P-006','P-007','P-008','P-009','YGR-001','YGR-002','YGR-003','YGR-004']
size=json.load(open(IMG+'/ukuran.json'))
kids=list(body)
heads=[i for i,c in enumerate(kids) if etree.QName(c).localname=='p' and sty(c)=='Heading3' and txt(c).startswith('Activity Diagram Fitur')]
assert len(heads)==13
for n,(i,code) in enumerate(zip(heads,codes)):
    dr=None
    for c in kids[i+1:i+4]:
        d=c.find('.//w:drawing',NS)
        if d is not None: dr=d; break
    assert dr is not None, code
    name=f'act_{code}.png'
    shutil.copy(f'{IMG}/activity-{code}.png', f'{work}/word/media/{name}')
    rid=f'rIdAct{n}'
    e=etree.SubElement(rr,'{%s}Relationship'%RN); e.set('Id',rid); e.set('Type','http://schemas.openxmlformats.org/officeDocument/2006/relationships/image'); e.set('Target','media/'+name)
    w,h=size[code]
    ext0=next(dr.iter('{%s}extent'%WP)); ocx,ocy=int(ext0.get('cx')),int(ext0.get('cy'))
    sc=min(ocx/(w*9525), ocy/(h*9525))  # muat di kotak ukuran gambar lama agar jumlah halaman tidak berubah
    cx,cy=int(w*9525*sc),int(h*9525*sc)
    for ex in dr.iter('{%s}extent'%WP): ex.set('cx',str(cx)); ex.set('cy',str(cy))
    for ex in dr.iter('{%s}ext'%A):
        if ex.get('cx'): ex.set('cx',str(cx)); ex.set('cy',str(cy))
    for bl in dr.iter('{%s}blip'%A):
        bl.set('{%s}embed'%R,rid)
rels.write(rels_p,xml_declaration=True,encoding='UTF-8',standalone=True)
tree.write(work+'/word/document.xml',xml_declaration=True,encoding='UTF-8',standalone=True)
if os.path.exists(DST): os.remove(DST)
with zipfile.ZipFile(DST,'w',zipfile.ZIP_DEFLATED) as z:
    z.write(work+'/[Content_Types].xml','[Content_Types].xml')
    for root,_,fs in os.walk(work):
        for f in fs:
            full=os.path.join(root,f); arc=os.path.relpath(full,work).replace(os.sep,'/')
            if arc!='[Content_Types].xml': z.write(full,arc)
print('ok')
