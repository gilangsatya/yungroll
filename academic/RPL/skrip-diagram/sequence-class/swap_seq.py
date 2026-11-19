import sys, os, shutil, zipfile
from lxml import etree
W='http://schemas.openxmlformats.org/wordprocessingml/2006/main'; R='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
WP='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'; A='http://schemas.openxmlformats.org/drawingml/2006/main'
NS={'w':W,'wp':WP,'a':A}
SRC,DST,IMG=sys.argv[1:4]
work=DST+'_dir'
if os.path.exists(work): shutil.rmtree(work)
zipfile.ZipFile(SRC).extractall(work)
tree=etree.parse(work+'/word/document.xml'); body=tree.getroot().find('w:body',NS)
def txt(c): return ''.join(c.itertext())
def sty(c):
    s=c.find('w:pPr/w:pStyle',NS); return s.get('{%s}val'%W) if s is not None else ''
rp=work+'/word/_rels/document.xml.rels'; rels=etree.parse(rp); RN='http://schemas.openxmlformats.org/package/2006/relationships'
from PIL import Image
kids=list(body)
heads=[i for i,c in enumerate(kids) if etree.QName(c).localname=='p' and sty(c)=='Heading3' and txt(c).startswith('Sequence Diagram Fitur')]
assert len(heads)==5, len(heads)
for n,i in enumerate(heads):
    dr=None
    for c in kids[i+1:i+40]:
        if etree.QName(c).localname=='p' and sty(c).startswith('Heading'): break
        d=c.find('.//w:drawing',NS)
        if d is not None: dr=d; break
    assert dr is not None, n
    png=f'{IMG}/seq{n+20}.png'; shutil.copy(png, f'{work}/word/media/seqnew{n+20}.png')
    rid=f'rIdSeq{n+20}'
    e=etree.SubElement(rels.getroot(),'{%s}Relationship'%RN); e.set('Id',rid); e.set('Type','http://schemas.openxmlformats.org/officeDocument/2006/relationships/image'); e.set('Target',f'media/seqnew{n+20}.png')
    w,h=Image.open(png).size
    sc=min(5943600/(w*9525), 7800000/(h*9525)); cx,cy=int(w*9525*sc),int(h*9525*sc)
    for ex in dr.iter('{%s}extent'%WP): ex.set('cx',str(cx)); ex.set('cy',str(cy))
    for ex in dr.iter('{%s}ext'%A):
        if ex.get('cx'): ex.set('cx',str(cx)); ex.set('cy',str(cy))
    for bl in dr.iter('{%s}blip'%A): bl.set('{%s}embed'%R,rid)
rels.write(rp,xml_declaration=True,encoding='UTF-8',standalone=True)
tree.write(work+'/word/document.xml',xml_declaration=True,encoding='UTF-8',standalone=True)
if os.path.exists(DST): os.remove(DST)
with zipfile.ZipFile(DST,'w',zipfile.ZIP_DEFLATED) as z:
    z.write(work+'/[Content_Types].xml','[Content_Types].xml')
    for root,_,fs in os.walk(work):
        for f in fs:
            full=os.path.join(root,f); arc=os.path.relpath(full,work).replace(os.sep,'/')
            if arc!='[Content_Types].xml': z.write(full,arc)
print('ok')
