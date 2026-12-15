"""Export a .pptx into public/deck.json + public/media/ for the live web deck.
Usage: python3 tools/export_deck.py path/to/deck.pptx   (needs: pip install python-pptx)"""
import sys, os, json, hashlib
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', 'public')
EMU = 914400

def color(c):
    try:
        if c and c.type is not None and c.rgb is not None:
            return '#' + str(c.rgb)
    except Exception:
        pass
    return None

def export(path):
    p = Presentation(path)
    media = os.path.join(PUB, 'media'); os.makedirs(media, exist_ok=True)
    slides = []
    for s in p.slides:
        bg = None
        try:
            if s.background.fill.type is not None:
                bg = '#' + str(s.background.fill.fore_color.rgb)
        except Exception:
            pass
        els = []
        for sh in s.shapes:
            e = {k: round(v / EMU, 4) for k, v in zip('xywh', (sh.left, sh.top, sh.width, sh.height))}
            if sh.shape_type == 13:
                fn = hashlib.sha1(sh.image.blob).hexdigest()[:12] + '.' + sh.image.ext
                fp = os.path.join(media, fn)
                if not os.path.exists(fp):
                    open(fp, 'wb').write(sh.image.blob)
                e.update(t='img', src='media/' + fn); els.append(e); continue
            if sh.shape_type in (9, 20):
                e.update(t='line')
                try:
                    e['c'] = '#' + str(sh.line.color.rgb); e['lw'] = sh.line.width / 12700
                except Exception:
                    e['c'] = '#9A968F'; e['lw'] = 1.5
                try:
                    e.update(bx=sh.begin_x / EMU, by=sh.begin_y / EMU, ex=sh.end_x / EMU, ey=sh.end_y / EMU)
                except Exception:
                    pass
                els.append(e); continue
            if getattr(sh, 'has_table', False) and sh.has_table:
                def cell(c):
                    fill = None
                    try:
                        if c.fill.type == 1: fill = '#' + str(c.fill.fore_color.rgb)
                    except Exception: pass
                    runs = [r for pp in c.text_frame.paragraphs for r in pp.runs]
                    col = color(runs[0].font.color) if runs else None
                    sz = runs[0].font.size.pt if runs and runs[0].font.size else None
                    return {'s': c.text, 'bg': fill, 'c': col, 'sz': sz, 'b': bool(runs and runs[0].font.bold)}
                e.update(t='table', rows=[[cell(c) for c in r.cells] for r in sh.table.rows]); els.append(e); continue
            e['t'] = 'box'
            try:
                ast = sh.auto_shape_type if sh.shape_type == 1 else None
                e['shape'] = 'oval' if ast == MSO_SHAPE.OVAL else ('round' if ast == MSO_SHAPE.ROUNDED_RECTANGLE else 'rect')
                if ast == MSO_SHAPE.ROUNDED_RECTANGLE:
                    e['rad'] = sh.adjustments[0]
            except Exception:
                e['shape'] = 'rect'
            try:
                if sh.fill.type == 1:
                    e['fill'] = '#' + str(sh.fill.fore_color.rgb)
            except Exception:
                pass
            try:
                if sh.line.fill.type == 1:
                    e['stroke'] = '#' + str(sh.line.color.rgb); e['sw'] = (sh.line.width or 12700) / 12700
                    if sh.line.dash_style is not None:
                        e['dash'] = 1
            except Exception:
                pass
            if sh.has_text_frame and sh.text_frame.text.strip():
                tf = sh.text_frame; paras = []
                for para in tf.paragraphs:
                    runs = [{'s': r.text, 'sz': r.font.size.pt if r.font.size else None, 'b': bool(r.font.bold),
                             'i': bool(r.font.italic), 'f': r.font.name, 'c': color(r.font.color)} for r in para.runs]
                    al = {None: 'l', 1: 'l', 2: 'c', 3: 'r'}.get(None if para.alignment is None else int(para.alignment), 'l')
                    paras.append({'r': runs, 'a': al, 'ls': para.line_spacing if isinstance(para.line_spacing, float) else None,
                                  'sa': para.space_after.pt if para.space_after else 0})
                va = {None: 't', 1: 't', 3: 'm', 4: 'b'}.get(None if tf.vertical_anchor is None else int(tf.vertical_anchor), 't')
                e.update(p=paras, va=va)
            els.append(e)
        notes = s.notes_slide.notes_text_frame.text.strip() if s.has_notes_slide else ''
        slides.append({'bg': bg, 'els': els, 'notes': notes})
    out = {'W': p.slide_width / EMU, 'H': p.slide_height / EMU, 'slides': slides}
    json.dump(out, open(os.path.join(PUB, 'deck.json'), 'w'))
    print(f'{len(slides)} slides -> public/deck.json')

if __name__ == '__main__':
    export(sys.argv[1])
