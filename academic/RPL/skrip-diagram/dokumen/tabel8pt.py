# -*- coding: utf-8 -*-
"""Ubah semua teks tabel di docx menjadi 8 pt (sz 16), termasuk tanda paragraf sel, dan rapatkan spasi sel (1 pt atas/bawah).
Pemakaian: python tabel8pt.py masuk.docx keluar.docx  (lalu buka di Word: Update Field untuk daftar isi)."""
import os, shutil, sys, zipfile
from lxml import etree

W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
NS = {'w': W}
q = lambda t: '{%s}%s' % (W, t)
SRC, DST = sys.argv[1:3]
work = DST + '_dir'
if os.path.exists(work):
    shutil.rmtree(work)
zipfile.ZipFile(SRC).extractall(work)
tree = etree.parse(work + '/word/document.xml')
body = tree.getroot().find('w:body', NS)
# elemen rPr yang menurut skema berada sesudah sz/szCs
SESUDAH = ('highlight', 'u', 'effect', 'bdr', 'shd', 'fitText', 'vertAlign', 'rtl', 'cs', 'em', 'lang', 'eastAsianLayout',
           'specVanish', 'oMath')


def set_sz(rpr):
    """Pasang sz dan szCs = 16 pada rPr dengan urutan skema yang benar."""
    for t in ('sz', 'szCs'):
        for e in rpr.findall('w:' + t, NS):
            rpr.remove(e)
    later = [c for c in rpr if etree.QName(c).localname in SESUDAH]
    for t in ('sz', 'szCs'):
        e = etree.Element(q(t))
        e.set(q('val'), '16')
        if later:
            later[0].addprevious(e)
        else:
            rpr.append(e)


for tbl in body.iter(q('tbl')):
    for p in tbl.iter(q('p')):
        ppr = p.find('w:pPr', NS)
        if ppr is None:
            ppr = etree.Element(q('pPr'))
            p.insert(0, ppr)
        sp = ppr.find('w:spacing', NS)
        if sp is None:
            sp = etree.Element(q('spacing'))
            later = [c for c in ppr if etree.QName(c).localname in ('ind', 'contextualSpacing', 'jc', 'textDirection',
                                                                     'textAlignment', 'outlineLvl', 'rPr')]
            if later:
                later[0].addprevious(sp)
            else:
                ppr.append(sp)
        sp.set(q('before'), '20'); sp.set(q('after'), '20'); sp.set(q('line'), '240'); sp.set(q('lineRule'), 'auto')
        # tanda paragraf ikut 8 pt: Word menghitung tinggi baris dari ukurannya juga
        mr = ppr.find('w:rPr', NS)
        if mr is None:
            mr = etree.SubElement(ppr, q('rPr'))
        set_sz(mr)
        for r in p.findall('.//w:r', NS):
            rpr = r.find('w:rPr', NS)
            if rpr is None:
                rpr = etree.Element(q('rPr'))
                r.insert(0, rpr)
            set_sz(rpr)
tree.write(work + '/word/document.xml', xml_declaration=True, encoding='UTF-8', standalone=True)
if os.path.exists(DST):
    os.remove(DST)
with zipfile.ZipFile(DST, 'w', zipfile.ZIP_DEFLATED) as z:
    z.write(work + '/[Content_Types].xml', '[Content_Types].xml')
    for root, _, fs in os.walk(work):
        for f in fs:
            full = os.path.join(root, f)
            arc = os.path.relpath(full, work).replace(os.sep, '/')
            if arc != '[Content_Types].xml':
                z.write(full, arc)
