import sys, os, shutil, zipfile
from lxml import etree
W='http://schemas.openxmlformats.org/wordprocessingml/2006/main'; NS={'w':W}
def q(t): return '{%s}%s'%(W,t)
SRC,DST=sys.argv[1:3]
work=DST+'_dir'
if os.path.exists(work): shutil.rmtree(work)
zipfile.ZipFile(SRC).extractall(work)
tree=etree.parse(work+'/word/document.xml'); body=tree.getroot().find('w:body',NS)
n=0
for tbl in body.iter(q('tbl')):
    cols=[g.get(q('w')) for g in tbl.findall('w:tblGrid/w:gridCol',NS)]
    if cols!=['2300','2375','4675']: continue
    n+=1
    for jc in tbl.findall('w:tblPr/w:jc',NS): jc.set(q('val'),'center')
    for tr in tbl.findall('w:tr',NS):
        tcs=tr.findall('w:tc',NS)
        texts=[''.join(tc.itertext()).strip() for tc in tcs]
        # judul alur: sel tunggal span 3 berwarna biru -> putih
        if len(tcs)==1:
            for shd in tcs[0].findall('w:tcPr/w:shd',NS): tcs[0].find('w:tcPr',NS).remove(shd)
        # header Aktor | Aplikasi -> rata tengah
        if texts==['Aktor','Aplikasi']:
            for p in tr.iter(q('p')):
                jc=p.find('w:pPr/w:jc',NS)
                if jc is not None: jc.set(q('val'),'center')
    for t in tbl.iter(q('t')):
        if t.text in ('Pre-Condition','Post-Condition'): t.text=t.text.replace('Condition','condition')
    for sz in list(tbl.iter(q('sz')))+list(tbl.iter(q('szCs'))): sz.set(q('val'),'20')
print('tabel UCD',n)
tree.write(work+'/word/document.xml',xml_declaration=True,encoding='UTF-8',standalone=True)
if os.path.exists(DST): os.remove(DST)
with zipfile.ZipFile(DST,'w',zipfile.ZIP_DEFLATED) as z:
    z.write(work+'/[Content_Types].xml','[Content_Types].xml')
    for root,_,fs in os.walk(work):
        for f in fs:
            full=os.path.join(root,f); arc=os.path.relpath(full,work).replace(os.sep,'/')
            if arc!='[Content_Types].xml': z.write(full,arc)
