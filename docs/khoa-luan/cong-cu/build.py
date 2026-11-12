# -*- coding: utf-8 -*-
"""Ghép nội dung (noi-dung/*.md) và hình (hinh/png, anh) thành file Word báo cáo khóa luận.
Trình bày đo theo đồ án mẫu KhoaLuan_MangXaHoi.pdf (lề, cỡ chữ, bìa, mục lục, bảng đặc tả use case).
Không cần thư viện ngoài: tự tạo file .docx (zip + WordprocessingML).
Chạy:  python cong-cu/build.py [đường dẫn file .docx ra]
"""
import os, re, sys, struct, zipfile, glob
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ND = os.path.join(ROOT, 'noi-dung')
OUT = sys.argv[1] if len(sys.argv) > 1 else r'Z:\DoAnTotNghiepData\Ôn báo cáo đồ án\KhoaLuan_ViecSV.docx'

TITLE_VN = 'HỆ THỐNG QUẢN LÝ VIỆC LÀM BÁN THỜI GIAN DÀNH CHO SINH VIÊN (VIỆCSV)'
TITLE_EN = 'A PART-TIME JOB MANAGEMENT SYSTEM FOR STUDENTS (VIECSV)'
MEMBERS = [('Phạm Quang Hiền', '22632341'), ('Phạm Ngọc Đăng', '22640201')]
GVHD = 'TS. Nguyễn Thị Hồng Lương'
GREEN = 'D9F1D0'  # màu hàng tiêu đề bảng trong đồ án mẫu

# lề thân bài (đo từ đồ án mẫu): trái 3,5 cm, phải 1,87 cm, trên/dưới 2 cm
CONTENT_W = 8788
CONTENT_EMU = CONTENT_W * 635
PG = '<w:pgSz w:w="11906" w:h="16838"/>'
MAR_BODY = '<w:pgMar w:top="1701" w:right="1134" w:bottom="1701" w:left="1984" w:header="260" w:footer="280" w:gutter="0"/>'
MAR_COVER = '<w:pgMar w:top="1134" w:right="720" w:bottom="570" w:left="1134" w:header="260" w:footer="280" w:gutter="0"/>'


# ------------------------------------------------------------------ thứ tự các file nội dung
def files_in_order():
    out = []
    def add(p):
        fp = os.path.join(ND, p)
        if os.path.exists(fp): out.append((fp, None))
    add('01-gioi-thieu.md'); add('02-phan-tich-yeu-cau.md'); add('03a-kien-truc.md'); add('03b-usecase.md')
    ucs = sorted(glob.glob(os.path.join(ND, 'uc', 'UC*.md')))
    if ucs:
        out.append((None, '## Sơ đồ Activity và Sequence'))
        out += [(u, None) for u in ucs]
    cls = [os.path.join(ND, 'class', f'{n}.md') for n in ('identity', 'recruitment', 'chat', 'notification', 'payment', 'review', 'moderation', 'assistant')]
    cls = [c for c in cls if os.path.exists(c)]
    if cls:
        out.append((None, '## Sơ đồ class')); out += [(c, None) for c in cls]
    dbs = [os.path.join(ND, 'db', f'{n}.md') for n in ('identity', 'recruitment', 'chat', 'notification', 'payment', 'review', 'moderation')]
    dbs = [c for c in dbs if os.path.exists(c)]
    if dbs:
        out.append((None, '## Sơ đồ cơ sở dữ liệu')); out += [(c, None) for c in dbs]
    add('04-hien-thuc.md'); add('05-ket-luan.md'); add('06-phu-luc.md')
    return out


# ------------------------------------------------------------------ phân tích Markdown
def parse(text):
    blocks = []
    lines = text.splitlines()
    i = 0
    in_comment = False
    while i < len(lines):
        s = lines[i].strip()
        if in_comment:
            if '-->' in s: in_comment = False
            i += 1; continue
        if s.startswith('<!--'):
            if '-->' not in s: in_comment = True
            i += 1; continue
        if not s:
            i += 1; continue
        m = re.match(r'^(#{1,5})\s+(.*)$', s)
        if m:
            blocks.append(('h', len(m.group(1)), m.group(2).strip())); i += 1; continue
        m = re.match(r'^!\[(.*?)\]\((.*?)\)\s*$', s)
        if m:
            blocks.append(('img', m.group(1).strip(), m.group(2).strip())); i += 1; continue
        if s.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].strip().startswith('|'):
                cells = [c.strip() for c in lines[i].strip().strip('|').split('|')]
                i += 1
                if all(re.match(r'^:?-{2,}:?$', c) for c in cells if c) and any(cells): continue
                rows.append(cells)
            cap = ''
            if i < len(lines) and lines[i].strip().startswith('Bảng:'):
                cap = lines[i].strip()[5:].strip(); i += 1
            blocks.append(('table', rows, cap)); continue
        m = re.match(r'^[-*]\s+(.*)$', s)
        if m:
            items = []
            while i < len(lines) and re.match(r'^\s*[-*]\s+', lines[i]):
                items.append(re.sub(r'^\s*[-*]\s+', '', lines[i]).strip()); i += 1
            blocks.append(('ul', items)); continue
        m = re.match(r'^\d+\.\s+(.*)$', s)
        if m:
            items = []
            while i < len(lines) and re.match(r'^\s*\d+\.\s+', lines[i]):
                items.append(re.sub(r'^\s*\d+\.\s+', '', lines[i]).strip()); i += 1
            blocks.append(('ol', items)); continue
        blocks.append(('p', s)); i += 1
    return blocks


# ------------------------------------------------------------------ XML cơ bản
def run(text, b=False, i=False, code=False, sz=None, color=None):
    pr = ''
    if code: pr += '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>'
    if b: pr += '<w:b/>'
    if i: pr += '<w:i/>'
    if color: pr += f'<w:color w:val="{color}"/>'
    if sz: pr += f'<w:sz w:val="{sz}"/><w:szCs w:val="{sz}"/>'
    elif code: pr += '<w:sz w:val="22"/><w:szCs w:val="22"/>'
    inner = ''
    for k, line in enumerate(text.split('\n')):
        if k: inner += '<w:br/>'
        for j, seg in enumerate(line.split('\t')):
            if j: inner += '<w:tab/>'
            if seg: inner += f'<w:t xml:space="preserve">{escape(seg)}</w:t>'
    return f'<w:r>{"<w:rPr>" + pr + "</w:rPr>" if pr else ""}{inner}</w:r>'


def inline(text, b=False, i=False, sz=None):
    out, pos = '', 0
    for m in re.finditer(r'(\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`)', text):
        if m.start() > pos: out += run(text[pos:m.start()], b=b, i=i, sz=sz)
        if m.group(2) is not None: out += run(m.group(2), b=True, i=i, sz=sz)
        elif m.group(3) is not None: out += run(m.group(3), b=b, i=True, sz=sz)
        else: out += run(m.group(4), b=b, i=i, code=True)
        pos = m.end()
    if pos < len(text): out += run(text[pos:], b=b, i=i, sz=sz)
    return out


def para(inner, style=None, jc=None, keep_next=False, before=None, after=None, ind=None, page_break_before=False, extra='', line=None):
    pr = ''
    if style: pr += f'<w:pStyle w:val="{style}"/>'
    if keep_next: pr += '<w:keepNext/>'
    if page_break_before: pr += '<w:pageBreakBefore/>'
    pr += extra
    if before is not None or after is not None or line is not None:
        pr += '<w:spacing' + (f' w:before="{before}"' if before is not None else '') + (f' w:after="{after}"' if after is not None else '') + (f' w:line="{line}" w:lineRule="auto"' if line is not None else '') + '/>'
    if ind: pr += ind
    if jc: pr += f'<w:jc w:val="{jc}"/>'
    return f'<w:p>{"<w:pPr>" + pr + "</w:pPr>" if pr else ""}{inner}</w:p>'


def png_size(path):
    with open(path, 'rb') as f: data = f.read()
    if data[:8] == b'\x89PNG\r\n\x1a\n':
        return struct.unpack('>II', data[16:24])
    k = 2
    while k < len(data):
        if data[k] != 0xFF: k += 1; continue
        mk = data[k + 1]
        if mk in (0xC0, 0xC1, 0xC2):
            hh, ww = struct.unpack('>HH', data[k + 5:k + 9]); return ww, hh
        k += 2 + struct.unpack('>H', data[k + 2:k + 4])[0]
    return 800, 600


def drawing_inline(did, name, descr, rid, wemu, hemu):
    return (f'<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="{int(wemu)}" cy="{int(hemu)}"/>'
            f'<wp:docPr id="{did}" name="{escape(name)}" descr="{escape(descr, {chr(34): "&quot;"})}"/>'
            '<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>'
            '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
            f'<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="{did}" name="{escape(name)}"/><pic:cNvPicPr/></pic:nvPicPr>'
            f'<pic:blipFill><a:blip r:embed="{rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
            f'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{int(wemu)}" cy="{int(hemu)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>'
            '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r>')


def caption_par(label, n, text, lab=None):
    ch, k = (lab or str(n)).rsplit('.', 1) if lab and '.' in lab else (None, str(n))
    pre = f'{ch}.' if ch else ''
    fld = (f'<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> SEQ {label} \\* ARABIC \\r {k} </w:instrText></w:r>'
           f'<w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>{k}</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>')
    bid = (5000 if label == 'Hình' else 6000) + n
    nm = ('_TocFig' if label == 'Hình' else '_TocTab') + str(n)
    return (f'<w:p><w:pPr><w:pStyle w:val="Caption"/></w:pPr><w:bookmarkStart w:id="{bid}" w:name="{nm}"/><w:r><w:t xml:space="preserve">{label} {pre}</w:t></w:r>{fld}'
            f'<w:r><w:t xml:space="preserve">: {escape(text)}</w:t></w:r><w:bookmarkEnd w:id="{bid}"/></w:p>')


BORDERS = '<w:tblBorders>' + ''.join(f'<w:{s} w:val="single" w:sz="4" w:space="0" w:color="000000"/>' for s in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV')) + '</w:tblBorders>'


class Doc:
    def __init__(self):
        self.body = []
        self.media = []
        self.rels = []
        self.counter = {'h': [0, 0, 0, 0, 0], 'fig': 0, 'tab': 0, 'ch': 0, 'figc': 0, 'tabc': 0, 'doc': 100, 'num': 10}
        self.numdefs = []
        self.toc = []
        self.figs = []
        self.tabs = []
        self.bm = 0
        self.html = []
        self.marks = []

    def add(self, xml): self.body.append(xml)

    def media_rel(self, path):
        self.media.append((f'image{len(self.media) + 1}' + os.path.splitext(path)[1].lower(), path))
        rid = f'rIdImg{len(self.media)}'
        self.rels.append((rid, 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image', 'media/' + self.media[-1][0]))
        self.counter['doc'] += 1
        return rid, self.counter['doc']

    def inline_img(self, path, wemu, name='Logo'):
        w, h = png_size(path)
        rid, did = self.media_rel(path)
        return drawing_inline(did, name, name, rid, wemu, wemu * h / w)

    # ---- tiêu đề: số mục + tab, thụt lề như đồ án mẫu
    def heading(self, level, text):
        c = self.counter['h']
        if level == 1:
            label, tab_label = text, text
            c[1:] = [0, 0, 0, 0]; c[0] += 1
            mm = re.match(r'CHƯƠNG\s+(\d+)', text)
            if mm:
                c[0] = int(mm.group(1)); self.counter['ch'] = c[0]; self.counter['figc'] = 0; self.counter['tabc'] = 0
        else:
            c[level - 1] += 1
            for k in range(level, 5): c[k] = 0
            num = '.'.join(str(c[k]) for k in range(level))
            label = f'{num} {text}'
            tab_label = f'{num}\t{text}' if level <= 3 else label
        if level == 1 and text.startswith('PHỤ LỤC'):
            self.add('<w:p><w:pPr>' + sect('rIdHdr', 'rIdFtr', 1) + '</w:pPr></w:p>')
        self.toc.append((level, tab_label, f'_Toc{self.bm + 1}'))
        self.html.append(f'<h{level} class="h{level}">{escape(label)}</h{level}>')
        self.marks.append(('h', tab_label))
        self.bm += 1
        pb = '<w:pageBreakBefore/>' if level == 1 else ''
        self.add(f'<w:p><w:pPr><w:pStyle w:val="Heading{level}"/>{pb}</w:pPr><w:bookmarkStart w:id="{self.bm}" w:name="_Toc{self.bm}"/>{run(tab_label)}<w:bookmarkEnd w:id="{self.bm}"/></w:p>')

    def image(self, caption, ref):
        if ref.startswith('hinh/'):
            path, rendered = os.path.join(ROOT, 'hinh', 'png', ref[5:] + '.png'), True
        else:
            base, rendered = os.path.join(ROOT, ref), False
            path = next((base + e for e in ('.png', '.jpg', '.jpeg') if os.path.exists(base + e)), base + '.png')
        self.counter['fig'] += 1
        n = self.counter['fig']
        self.counter['figc'] += 1
        lab = f"{self.counter['ch']}.{self.counter['figc']}"
        self.figs.append((n, lab, caption))
        wemu = 0
        if os.path.exists(path):
            w, h = png_size(path)
            if rendered: w, h = w / 2, h / 2
            wemu, hemu = w * 9525, h * 9525
            if wemu < CONTENT_EMU * 0.5:
                s = min(CONTENT_EMU * 0.6 / wemu, 1.6); wemu *= s; hemu *= s
            if wemu > CONTENT_EMU:
                s = CONTENT_EMU / wemu; wemu *= s; hemu *= s
            if hemu > 21 * 360000:
                s = 21 * 360000 / hemu; wemu *= s; hemu *= s
            rid, did = self.media_rel(path)
            self.add(para(drawing_inline(did, f'Hình {lab}', caption, rid, wemu, hemu), jc='center', keep_next=True, before=120, after=60, line=240))
        else:
            self.add(para(run(f'[Chưa có ảnh: {ref}. Sẽ bổ sung]', i=True, color='C00000'), jc='center', keep_next=True, before=120, after=60,
                          extra='<w:pBdr><w:top w:val="dashed" w:sz="6" w:space="8" w:color="999999"/><w:left w:val="dashed" w:sz="6" w:space="8" w:color="999999"/><w:bottom w:val="dashed" w:sz="6" w:space="8" w:color="999999"/><w:right w:val="dashed" w:sz="6" w:space="8" w:color="999999"/></w:pBdr>'))
        self.add(caption_par('Hình', n, caption, lab))
        img = f'<img src="file:///{path.replace(chr(92), "/")}" style="width:{wemu / 360000:.2f}cm">' if os.path.exists(path) else '[chưa có ảnh]'
        self.html.append(f'<div class="fig">{img}</div><div class="cap">Hình {lab}: {escape(caption)}</div>')
        self.marks.append(('fig', f'Hình {lab}: {caption}'))

    def _caption(self, cap):
        if not cap: return
        self.counter['tab'] += 1
        n = self.counter['tab']
        self.counter['tabc'] += 1
        lab = f"{self.counter['ch']}.{self.counter['tabc']}"
        self.tabs.append((n, lab, cap))
        self.add(caption_par('Bảng', n, cap, lab))
        self.marks.append(('tab', f'Bảng {lab}: {cap}'))
        self.html.append(f'<div class="cap">Bảng {lab}: {escape(cap)}</div>')

    # ---- bảng thường: hàng tiêu đề xanh nhạt, chữ nhỏ như đồ án mẫu
    def table(self, rows, cap):
        if not rows: return
        ncol = max(len(r) for r in rows)
        rows = [r + [''] * (ncol - len(r)) for r in rows]
        wts = []
        for c in range(ncol):
            mx = max(len(re.sub(r'[*`]', '', r[c])) for r in rows)
            avg = sum(len(r[c]) for r in rows) / len(rows)
            wts.append(max(9, min(60, (mx + avg) / 2 + 2)))
        tot = sum(wts)
        cw = [int(CONTENT_W * w / tot) for w in wts]
        cw[-1] += CONTENT_W - sum(cw)
        x = f'<w:tbl><w:tblPr><w:tblW w:w="{CONTENT_W}" w:type="dxa"/>{BORDERS}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr>'
        x += '<w:tblGrid>' + ''.join(f'<w:gridCol w:w="{w}"/>' for w in cw) + '</w:tblGrid>'
        for ri, r in enumerate(rows):
            hdr = ri == 0
            x += '<w:tr><w:trPr><w:cantSplit/>' + ('<w:tblHeader/>' if hdr else '') + '</w:trPr>'
            for ci, cell in enumerate(r):
                shade = ''
                content = ''
                for part in cell.replace('<br>', '\n').split('\n'):
                    content += f'<w:p><w:pPr><w:pStyle w:val="TableText"/>{"<w:jc w:val=\"center\"/>" if hdr else ""}</w:pPr>{inline(part, b=hdr, sz=21)}</w:p>'
                x += f'<w:tc><w:tcPr><w:tcW w:w="{cw[ci]}" w:type="dxa"/>{shade}</w:tcPr>{content}</w:tc>'
            x += '</w:tr>'
        self.add(x + '</w:tbl>')
        self.html.append('<table>' + ''.join('<tr>' + ''.join((f'<th style="width:{cw[ci] * 100 / CONTENT_W:.1f}%">' if ri == 0 else '<td>') + escape(re.sub(r'[*`]', '', c)) + ('</th>' if ri == 0 else '</td>') for ci, c in enumerate(r)) + '</tr>' for ri, r in enumerate(rows)) + '</table>')
        if cap: self._caption(cap)
        else: self.add(para('', after=60))

    # ---- đặc tả use case: MỘT bảng như đồ án mẫu (trang 80-81)
    def uc_spec(self, blocks):
        half = CONTENT_W // 2
        rows, html_rows = [], []
        cap = ''

        def cellp(runs, ind=None, jc='both'):
            return para(runs, style='UCText', jc=jc, ind=ind)

        def full(paras, fill=None):
            shd = f'<w:shd w:val="clear" w:color="auto" w:fill="{fill}"/>' if fill else ''
            rows.append(f'<w:tr><w:trPr>{"<w:cantSplit/>" if fill else ""}</w:trPr><w:tc><w:tcPr><w:tcW w:w="{CONTENT_W}" w:type="dxa"/><w:gridSpan w:val="2"/>{shd}</w:tcPr>{"".join(paras)}</w:tc></w:tr>')

        def plain(t): return re.sub(r'[*`]', '', t)

        state = {'sec': None, 'pend': []}

        def flush():
            pend, sec = state['pend'], state['sec']
            if not pend: return
            if sec and ('thay thế' in sec or 'ngoại lệ' in sec):
                groups, cur = [], []
                for ln in pend:
                    if re.match(r'^\d+\.\d+\s', ln) and not re.match(r'^\d+\.\d+\.\d+', ln):
                        if cur: groups.append(cur)
                        cur = [ln]
                    else: cur.append(ln)
                if cur: groups.append(cur)
                for g in groups: full([self._flow_line(ln) for ln in g])
            else:
                full([self._flow_line(ln) for ln in pend])
            html_rows.extend(plain(l) for l in pend)
            state['pend'] = []

        for b in blocks:
            k = b[0]
            if k == 'p':
                m = re.match(r'^\*\*(.+?):\*\*\s*(.*)$', b[1])
                if m and m.group(2):
                    flush(); state['sec'] = None
                    full([cellp(run(m.group(1) + ': ', b=True, sz=24) + inline(m.group(2), sz=24))])
                    html_rows.append(plain(b[1]))
                elif m:
                    flush()
                    state['sec'] = m.group(1)
                    title = re.sub(r'\((\w+ flow)\)', r'( \1 )', m.group(1)) + ':'
                    full([cellp(run(title, b=True, sz=24), jc='left')])
                    html_rows.append(title)
                elif b[1].startswith('Bảng:'): cap = b[1][5:].strip()
                else: state['pend'].append(b[1])
            elif k == 'table':
                flush()
                if b[2]: cap = b[2]
                for ri, r in enumerate(b[1]):
                    cells = ''
                    for ci in range(2):
                        t = r[ci] if ci < len(r) else ''
                        if ri == 0: pp = cellp(run(t, b=True, sz=24), jc='center')
                        else: pp = cellp(inline(t, sz=24), jc='left') if t else cellp('', jc='left')
                        cells += f'<w:tc><w:tcPr><w:tcW w:w="{half}" w:type="dxa"/></w:tcPr>{pp}</w:tc>'
                    rows.append(f'<w:tr><w:trPr>{"<w:cantSplit/><w:tblHeader/>" if ri == 0 else "<w:cantSplit/>"}</w:trPr>{cells}</w:tr>')
                    html_rows.append(' | '.join(plain(c) for c in r))
            elif k == 'ul':
                state['pend'].extend('- ' + t for t in b[1])
            elif k == 'ol':
                state['pend'].extend(f'{n}. {t}' for n, t in enumerate(b[1], 1))
        flush()
        x = (f'<w:tbl><w:tblPr><w:tblW w:w="{CONTENT_W}" w:type="dxa"/>{BORDERS}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="85" w:type="dxa"/><w:right w:w="85" w:type="dxa"/></w:tblCellMar></w:tblPr>'
             f'<w:tblGrid><w:gridCol w:w="{half}"/><w:gridCol w:w="{CONTENT_W - half}"/></w:tblGrid>' + ''.join(rows) + '</w:tbl>')
        self.add(x)
        self.html.append('<table>' + ''.join(f'<tr><td>{escape(t)}</td></tr>' for t in html_rows) + '</table>')
        if cap: self._caption(cap)
        else: self.add(para('', after=60))

    def _flow_line(self, ln):
        m = re.match(r'^(\d+(?:\.\d+)+)\s+(.*)$', ln)
        if m:
            deep = m.group(1).count('.') >= 2
            ind = '<w:ind w:left="340"/>' if deep else None
            return para(run(m.group(1) + '  ', b=True, sz=24) + inline(m.group(2), sz=24), style='UCText', ind=ind)
        if ln.startswith('- '):
            return para(run('-  ', sz=24) + inline(ln[2:], sz=24), style='UCText', ind='<w:ind w:left="340" w:hanging="227"/>')
        if re.match(r'^(Quay lại|Kết thúc|Tiếp tục)', ln):
            return para(inline(ln, i=True, sz=24), style='UCText', ind='<w:ind w:left="340"/>', jc='left')
        return para(inline(ln, sz=24), style='UCText')

    def lst(self, kind, items):
        num = self.counter['num']; self.counter['num'] += 1
        self.numdefs.append((num, 1 if kind == 'ul' else 2))
        self.html.append(('<ul>' if kind == 'ul' else '<ol>') + ''.join('<li>' + escape(re.sub(r'[*`]', '', t)) + '</li>' for t in items) + ('</ul>' if kind == 'ul' else '</ol>'))
        for t in items:
            self.add(f'<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="{num}"/></w:numPr></w:pPr>{inline(t)}</w:p>')


# ------------------------------------------------------------------ bìa, các trang đầu (số đo từ đồ án mẫu)
def cover(doc, vn=True):
    logo = doc.inline_img(os.path.join(ROOT, 'anh', 'logo-iuh.png'), 3708400)
    c = lambda t, sz=28, b=True, before=0, after=0, brk=False: para(run(t, b=b, sz=sz), jc='center', before=before, after=after, page_break_before=brk, line=240)
    if vn:
        head = [c('BỘ CÔNG THƯƠNG'), c('TRƯỜNG ĐẠI HỌC CÔNG NGHIỆP TP. HỒ CHÍ MINH'), c('KHOA CÔNG NGHỆ THÔNG TIN')]
        kl, title = 'KHÓA LUẬN TỐT NGHIỆP', TITLE_VN
        rows = ['Ngành: Kỹ thuật phần mềm', 'GVHD: ' + GVHD, f'Nhóm: {MEMBERS[0][0]} - {MEMBERS[0][1]}', f'{MEMBERS[1][0]} - {MEMBERS[1][1]}']
        date = [c('TP. HỒ CHÍ MINH, THÁNG 11 NĂM 2026', 26, before=1860)]
    else:
        head = [c('MINISTRY OF INDUSTRY AND TRADE', brk=True), c('INDUSTRIAL UNIVERSITY OF HO CHI MINH CITY'), c('FACULTY OF INFORMATION TECHNOLOGY')]
        kl, title = 'GRADUATION THESIS', TITLE_EN
        rows = ['Major: Software Engineering', 'Supervisor: Dr. Nguyen Thi Hong Luong', 'Group: Pham Quang Hien - 22632341', 'Pham Ngoc Dang - 22640201']
        date = [c('HO CHI MINH CITY, NOVEMBER', 26, before=1860), c('2026', 26)]
    P = head
    P.append(para(logo, jc='center', before=1032, after=0, line=240))
    P.append(c(kl, before=680))
    P.append(c(title, 40, before=980))
    for k, t in enumerate(rows):
        P.append(para(run(t, sz=32), ind=f'<w:ind w:left="{3600 if k == 3 else 2860}"/>', before=2420 if k == 0 else 0, after=120, line=240))
    return P + date


def front_pages(doc):
    """Abstract, lời cảm ơn, nhận xét: bố cục theo đồ án mẫu (trang 3-7)"""
    F = []
    IND = '<w:ind w:firstLine="680"/>'
    title = lambda t: para(run(t, b=True), jc='center', page_break_before=True)
    pr = lambda t: para(inline(t), jc='both', ind=IND)
    dots = '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="8600"/></w:tabs>'
    dotline = lambda: para('<w:r><w:tab/></w:r>', extra=dots, after=60, line=240)
    F.append(title('ABSTRACT'))
    F.append(pr('This graduation thesis presents the analysis, design and implementation of ViecSV, a web system that connects students who look for part-time jobs with businesses that need part-time or seasonal staff. Searching for a job that fits a student\'s schedule, location and major is still costly, while small shops and businesses find it hard to reach suitable candidates and to verify each other. The system serves students, employers and administrators: students manage profiles and CVs, search and receive recommended jobs, apply online and track their applications. Employers manage a company profile, publish paid job postings, review applications, invite candidates to interviews by email and search for candidates. Administrators manage users, verify employers, moderate postings and reports and read statistics. Two-way reviews after work, web and email notifications, messaging and an AI assistant complete the system.'))
    F.append(pr('The system follows an event-driven microservice architecture. A React 19 single-page application talks to eight Spring Boot (Java 21) services through a Spring Cloud Gateway. Every service owns a PostgreSQL schema, Apache Kafka carries asynchronous events, Redis provides rate limiting and counters, and Eureka provides service discovery. Authentication relies on JWT access tokens with rotating refresh tokens. Posting fees are paid online through payOS, and the whole system is packaged with Docker Compose.'))
    F.append(pr('For intelligent features, the Google Gemini API powers the AI assistant and compares the meaning of a student\'s major and skills with job content to recommend jobs and rank candidates, with a keyword table as a fallback. The thesis specifies 41 use cases with activity and sequence diagrams, documents the class and database models of every service, and describes the implementation and a user guide.'))
    F.append(para(run('Keywords: Part-time jobs, Microservices, Apache Kafka, Spring Boot, React, Online payment, Job recommendation.', b=True), jc='both', ind=IND))
    F.append(title('LỜI CẢM ƠN'))
    F.append(pr('Khóa luận tốt nghiệp không chỉ là cột mốc ý nghĩa khép lại hành trình học tập và rèn luyện dưới mái trường đại học, mà còn là bước chuyển mình quan trọng, đánh dấu sự trưởng thành về tư duy và tri thức để chúng tôi tự tin bước vào môi trường nghề nghiệp trong tương lai. Để hoàn thành đề tài này, chúng tôi đã nhận được sự quan tâm, hướng dẫn và hỗ trợ quý báu từ quý thầy cô và gia đình.'))
    F.append(pr(f'Trước hết, chúng tôi xin bày tỏ lòng biết ơn sâu sắc và chân thành nhất đến giảng viên hướng dẫn, {GVHD}, người đã trực tiếp định hướng, dẫn dắt và đồng hành cùng nhóm trong suốt quá trình thực hiện đề tài. Những góp ý chuyên môn quý báu, tinh thần làm việc nghiêm túc và sự tận tâm của cô đã giúp chúng tôi hoàn thiện khóa luận một cách khoa học và hiệu quả.'))
    F.append(pr('Chúng tôi cũng xin trân trọng cảm ơn Ban Chủ nhiệm Khoa Công nghệ Thông tin cùng toàn thể quý thầy cô Trường Đại học Công nghiệp Thành phố Hồ Chí Minh đã tận tình giảng dạy, truyền đạt kiến thức và tạo điều kiện thuận lợi cho chúng tôi trong suốt quá trình học tập và nghiên cứu.'))
    F.append(pr('Mặc dù đã nỗ lực hoàn thành đề tài với tinh thần nghiêm túc và trách nhiệm cao, khóa luận khó tránh khỏi những hạn chế nhất định do giới hạn về thời gian và kinh nghiệm. Chúng tôi rất mong nhận được những ý kiến đóng góp từ quý thầy cô để đề tài được hoàn thiện hơn.'))
    F.append(pr('Cuối cùng, chúng tôi xin gửi lời tri ân sâu sắc đến gia đình và bạn bè đã luôn là chỗ dựa tinh thần vững chắc, động viên và hỗ trợ chúng tôi trong suốt quá trình học tập và thực hiện đề tài.'))
    F.append(pr('Xin trân trọng cảm ơn!'))
    RI = '<w:ind w:left="3100"/>'
    for t in ('TP. Hồ Chí Minh, tháng 11 năm 2026', 'SINH VIÊN THỰC HIỆN', '(Ký và ghi rõ họ tên)', ''):
        F.append(para(run(t) if t else '', jc='center', ind=RI, line=240, after=60))
    F.append(para(run('Phạm Quang Hiền' + ' ' * 13 + 'Phạm Ngọc Đăng'), jc='center', ind=RI, line=240))
    F.append(title('NHẬN XÉT VÀ ĐÁNH GIÁ CỦA GIẢNG VIÊN HƯỚNG DẪN'))
    F.append(para(run('Tên đề tài: ' + TITLE_VN.replace(' (VIỆCSV)', '')), line=240, after=0))
    F.append(para(run('Sinh viên thực hiện: ' + MEMBERS[0][1] + ' - ' + MEMBERS[0][0]), before=560, after=0))
    F.append(para(run(MEMBERS[1][1] + ' - ' + MEMBERS[1][0]), ind='<w:ind w:left="2160"/>', after=100))
    for h in ('1. Tinh thần, thái độ, tác phong làm việc của sinh viên', '2. Kết quả thực hiện', '3. Kiến thức chuyên môn của sinh viên'):
        F.append(para(run(h), after=60, line=240)); F += [dotline(), dotline(), dotline()]
    F.append(para(run('Kết luận:') + '<w:r><w:tab/></w:r>', extra=dots, before=120, line=240))
    L = dict(line=240, after=60)
    sig = lambda lab, name: [para('', **L), para('', **L), para(run('TP.HCM, Ngày ....... tháng ........ năm 2026'), jc='center', ind=RI, **L),
                             para(run(lab), jc='center', ind=RI, **L), para(run('(Ký và ghi rõ họ tên)'), jc='center', ind=RI, **L),
                             para('', **L), para('', **L), para(run(name), jc='center', ind=RI, **L)]
    F += sig('GIẢNG VIÊN HƯỚNG DẪN', GVHD)
    for t in ('NHẬN XÉT VÀ ĐÁNH GIÁ CỦA GIẢNG VIÊN PHẢN BIỆN 1', 'NHẬN XÉT VÀ ĐÁNH GIÁ CỦA GIẢNG VIÊN PHẢN BIỆN 2'):
        F.append(title(t))
        F += [para('<w:r><w:tab/></w:r>', extra=dots, after=20, line=240) for _ in range(28)]
        F += sig('GIẢNG VIÊN PHẢN BIỆN', 'TS. ' + '.' * 28)
    return F


def toc_field(instr, entries, fig=False):
    """Trường mục lục (Word cập nhật khi mở); hiện sẵn các dòng có số trang ước lượng. entries: (cấp, chữ, số trang)"""
    begin = '<w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r><w:r><w:instrText xml:space="preserve"> ' + instr + ' </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>'
    end = '<w:r><w:fldChar w:fldCharType="end"/></w:r>'
    out = []
    for k, (lvl, text, pg, anchor) in enumerate(entries):
        style = 'TOCFig' if fig else f'TOC{min(lvl, 3)}'
        body = run(text) + '<w:r><w:tab/></w:r>' + run(str(pg))
        if anchor: body = f'<w:hyperlink w:anchor="{anchor}" w:history="1">{body}</w:hyperlink>'
        inner = (begin if k == 0 else '') + body + (end if k == len(entries) - 1 else '')
        out.append(f'<w:p><w:pPr><w:pStyle w:val="{style}"/></w:pPr>{inner}</w:p>')
    if not entries: out.append(f'<w:p>{begin}{end}</w:p>')
    return out


def sect(hdr=None, ftr=None, start=None, cover=False):
    x = '<w:sectPr>'
    if hdr: x += f'<w:headerReference w:type="default" r:id="{hdr}"/>'
    if ftr: x += f'<w:footerReference w:type="default" r:id="{ftr}"/>'
    x += PG + (MAR_COVER if cover else MAR_BODY)
    if start is not None: x += f'<w:pgNumType w:start="{start}"/>'
    return x + '</w:sectPr>'


def estimate_pages(doc, intro_html):
    """Dàn trang bản HTML song song bằng Chrome để ước lượng số trang (Word sẽ cập nhật lại khi mở)."""
    import subprocess, tempfile
    css = ('@page{size:A4;margin:3cm 2cm 3cm 3.5cm}body{font-family:"Times New Roman";font-size:13pt;line-height:1.5;margin:0}'
           'p{margin:0 0 6pt;text-align:justify}h1{font-size:16pt;text-align:center;break-before:page;margin:0 0 6pt}'
           'h2{font-size:14pt;margin:6pt 0 6pt}h3,h4,h5{font-size:13pt;margin:6pt 0 6pt}li{margin:0 0 3pt}ul,ol{margin:0 0 6pt}'
           'table{border-collapse:collapse;width:100%;font-size:10.5pt;line-height:1.25;table-layout:fixed}td,th{border:.5pt solid #000;padding:1pt 3pt;vertical-align:top}'
           '.cap{text-align:center;font-style:italic;font-size:12pt;margin:3pt 0 12pt}.fig{text-align:center;margin:6pt 0 3pt}img{max-height:21cm}')
    html = f'<!doctype html><meta charset="utf-8"><style>{css}</style><body>{intro_html}{"".join(doc.html)}</body>'
    tmp = tempfile.mkdtemp()
    hp, pp = os.path.join(tmp, 'a.html'), os.path.join(tmp, 'a.pdf')
    open(hp, 'w', encoding='utf-8').write(html)
    env = dict(os.environ)
    env.setdefault('NODE_PATH', r'C:/Users/phamq/AppData/Local/Temp/claude/z--DoAnTotNghiep/66c0e721-40ba-4eee-9c26-f9efbd643358/scratchpad/shot/node_modules')
    try:
        subprocess.run(['node', os.path.join(ROOT, 'cong-cu', 'trang.js'), hp, pp], env=env, check=True, capture_output=True, timeout=300)
        import pymupdf
        norm = lambda t: re.sub(r'\s+', '', t)
        pages = [norm(pg.get_text()) for pg in pymupdf.open(pp)]
    except Exception as e:
        print('không ước lượng được số trang:', e); return {}
    res, last = {}, {'h': 0, 'fig': 0, 'tab': 0}
    for kind, label in doc.marks:
        key = norm(label.replace('\t', ''))[:40]
        for k in range(last[kind], len(pages)):
            if key in pages[k]:
                res[(kind, label)] = k + 1; last[kind] = k; break
    return res


LMD = ['Việc làm bán thời gian là nhu cầu thật của nhiều sinh viên: vừa có thu nhập, vừa tích lũy kinh nghiệm trong lúc còn đi học. Tuy vậy, việc tìm được công việc phù hợp với lịch học, khu vực sinh sống và ngành học vẫn tốn nhiều công sức, trong khi các cửa hàng, doanh nghiệp nhỏ cần nhân sự thời vụ lại khó tiếp cận đúng ứng viên và khó kiểm chứng độ tin cậy của đôi bên. Khóa luận xây dựng ViệcSV, một hệ thống web kết nối hai phía này, có kiểm duyệt nội dung, thu phí đăng tin để duy trì hệ thống và đánh giá hai chiều sau khi làm việc.',
       'Khóa luận gồm năm chương: **Chương 1** giới thiệu đề tài, **Chương 2** phân tích yêu cầu, **Chương 3** phân tích và thiết kế hệ thống (kiến trúc, use case, activity và sequence, lớp, cơ sở dữ liệu), **Chương 4** hiện thực ứng dụng web, **Chương 5** kết luận và hướng phát triển.']


def main():
    doc = Doc()
    for fp, hdr in files_in_order():
        if hdr:
            level = len(re.match(r'^#+', hdr).group(0)); doc.heading(level, hdr.lstrip('#').strip()); continue
        blocks = parse(open(fp, encoding='utf-8').read())
        # use case: gom phần mô tả thành một bảng
        if os.sep + 'uc' + os.sep in fp:
            s0 = next((k for k, b in enumerate(blocks) if b[0] == 'p' and b[1].startswith('**Tên use case')), None)
            if s0 is not None:
                e0 = next((k for k in range(s0, len(blocks)) if blocks[k][0] == 'h'), len(blocks))
                blocks = blocks[:s0] + [('ucspec', blocks[s0:e0])] + blocks[e0:]
        for b in blocks:
            k = b[0]
            if k == 'h': doc.heading(b[1], b[2])
            elif k == 'p':
                long_text = len(b[1]) > 90 and not b[1].startswith('**') and not re.match(r'^\d', b[1])
                if re.match(r'^\[\d+\]\.', b[1]):
                    doc.add(para(inline(b[1]), jc='left', ind='<w:ind w:left="567" w:hanging="567"/>'))
                    doc.html.append('<p>' + escape(re.sub(r'[*`]', '', b[1])) + '</p>')
                    continue
                doc.add(para(inline(b[1]), jc='both', ind='<w:ind w:firstLine="680"/>' if long_text else None))
                doc.html.append('<p style="' + ('text-indent:1.2cm' if long_text else '') + '">' + escape(re.sub(r'[*`]', '', b[1])) + '</p>')
            elif k == 'ucspec': doc.uc_spec(b[1])
            elif k == 'img': doc.image(b[1], b[2])
            elif k == 'table': doc.table(b[1], b[2])
            elif k in ('ul', 'ol'): doc.lst(k, b[1])
    intro_html = '<h1 class="h1">LỜI MỞ ĐẦU</h1>' + ''.join('<p style="text-indent:1.2cm">' + escape(re.sub(r'[*`]', '', t)) + '</p>' for t in LMD)
    pages = estimate_pages(doc, intro_html)
    pg = lambda kind, label: pages.get((kind, label), '')
    fig_pages = max(1, -(-len(doc.figs) // 22))
    tab_pages = max(1, -(-len(doc.tabs) // 22))
    toc_entries = [(1, 'DANH MỤC HÌNH ẢNH', 1, '_TocDMH'), (1, 'DANH MỤC BẢNG BIỂU', 1 + fig_pages, '_TocDMB'), (1, 'DANH MỤC TỪ VIẾT TẮT', 1 + fig_pages + tab_pages, '_TocDMV'), (1, 'LỜI MỞ ĐẦU', 1, '_TocLMD')]
    toc_entries += [(l, t, pg('h', t), bm) for l, t, bm in doc.toc if l <= 3]
    fig_entries = [(1, f'Hình {lab}:\t{c}', pg('fig', f'Hình {lab}: {c}'), f'_TocFig{n}') for n, lab, c in doc.figs]
    tab_entries = [(1, f'Bảng {lab}:\t{c}', pg('tab', f'Bảng {lab}: {c}'), f'_TocTab{n}') for n, lab, c in doc.tabs]
    bmk = {'DANH MỤC HÌNH ẢNH': ('_TocDMH', 9001), 'DANH MỤC BẢNG BIỂU': ('_TocDMB', 9002), 'LỜI MỞ ĐẦU': ('_TocLMD', 9003), 'DANH MỤC TỪ VIẾT TẮT': ('_TocDMV', 9004)}
    abbr = [('AI', 'Artificial Intelligence, trí tuệ nhân tạo'), ('API', 'Application Programming Interface, giao diện lập trình ứng dụng'), ('CD', 'Compact Disc, đĩa lưu trữ'),
            ('CSDL', 'Cơ sở dữ liệu'), ('CV', 'Curriculum Vitae, bản tóm tắt hồ sơ cá nhân'), ('DTO', 'Data Transfer Object, đối tượng trao đổi dữ liệu'),
            ('ERD', 'Entity Relationship Diagram, sơ đồ thực thể và quan hệ'), ('GVHD', 'Giảng viên hướng dẫn'), ('HTML', 'HyperText Markup Language, ngôn ngữ đánh dấu siêu văn bản'),
            ('HTTP', 'HyperText Transfer Protocol, giao thức truyền siêu văn bản'), ('HTTPS', 'HTTP Secure, HTTP có mã hóa'), ('JPA', 'Java Persistence API, giao diện lưu trữ dữ liệu của Java'),
            ('JSON', 'JavaScript Object Notation, định dạng trao đổi dữ liệu'), ('JWT', 'JSON Web Token, chuỗi đã ký dùng để xác thực'), ('KLTN', 'Khóa luận tốt nghiệp'),
            ('LLM', 'Large Language Model, mô hình ngôn ngữ lớn'), ('OTP', 'One-Time Password, mật khẩu dùng một lần'), ('PDF', 'Portable Document Format, định dạng tài liệu di động'),
            ('RBAC', 'Role-Based Access Control, phân quyền theo vai trò'), ('REST', 'Representational State Transfer, kiểu thiết kế API qua HTTP'),
            ('SQL', 'Structured Query Language, ngôn ngữ truy vấn có cấu trúc'), ('UC', 'Use case, ca sử dụng'), ('UI', 'User Interface, giao diện người dùng'), ('URL', 'Uniform Resource Locator, địa chỉ tài nguyên')]
    tmp = Doc(); tmp.table([['STT', 'Từ viết tắt', 'Ý nghĩa']] + [[str(k), a, b] for k, (a, b) in enumerate(abbr, 1)], None)
    abbr_xml = [x for x in tmp.body if x]
    h1s = lambda t: (f'<w:p><w:pPr><w:pStyle w:val="Heading1Small"/><w:pageBreakBefore/></w:pPr><w:bookmarkStart w:id="{bmk[t][1]}" w:name="{bmk[t][0]}"/>{run(t)}<w:bookmarkEnd w:id="{bmk[t][1]}"/></w:p>')
    cov = cover(doc, True) + cover(doc, False)
    pre = cov + ['<w:p><w:pPr>' + sect('rIdHdr0', cover=True) + '</w:pPr></w:p>']
    front = front_pages(doc) + ['<w:p><w:pPr>' + sect('rIdHdrE') + '</w:pPr></w:p>']
    mucluc = [para(run('MỤC LỤC', b=True, sz=28), jc='center', page_break_before=True)] + toc_field('TOC \\o "1-3" \\h \\z \\u', toc_entries) + ['<w:p><w:pPr>' + sect('rIdHdr') + '</w:pPr></w:p>']
    dm = ([h1s('DANH MỤC HÌNH ẢNH')] + toc_field('TOC \\h \\z \\c "Hình"', fig_entries, True) + [h1s('DANH MỤC BẢNG BIỂU')] + toc_field('TOC \\h \\z \\c "Bảng"', tab_entries, True) + [h1s('DANH MỤC TỪ VIẾT TẮT')] + abbr_xml
          + ['<w:p><w:pPr>' + sect('rIdHdr', None, 1) + '</w:pPr></w:p>'])
    lmd = [h1s('LỜI MỞ ĐẦU')] + [para(inline(t), jc='both', ind='<w:ind w:firstLine="680"/>') for t in LMD]
    body = ''.join(front) + ''.join(mucluc) + ''.join(dm) + ''.join(lmd) + ''.join(doc.body)
    sect_end = sect('rIdHdr', 'rIdFtr2', None)
    NS = ('xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
          'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"')
    document = f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document {NS}><w:body>{body}{sect_end}</w:body></w:document>'

    def hstyle(n, sz, b=True, ind='', name=None, outline=None, before=120, after=120, jc=None):
        o = n - 1 if outline is None else outline
        jcx = f'<w:jc w:val="{jc}"/>' if jc else ''
        nm = ('heading ' + str(n)) if not name else name
        return (f'<w:style w:type="paragraph" w:styleId="{name or "Heading" + str(n)}"><w:name w:val="{nm}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="9"/><w:qFormat/>'
                f'<w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="{before}" w:after="{after}"/>{ind}{jcx}<w:outlineLvl w:val="{o}"/></w:pPr>'
                f'<w:rPr>{"<w:b/>" if b else ""}<w:sz w:val="{sz}"/><w:szCs w:val="{sz}"/></w:rPr></w:style>')
    tabs_r = '<w:tab w:val="right" w:leader="dot" w:pos="8788"/>'
    styles = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
              '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="26"/><w:szCs w:val="26"/><w:lang w:val="vi-VN" w:eastAsia="vi-VN" w:bidi="ar-SA"/></w:rPr></w:rPrDefault>'
              '<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="360" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>'
              '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>'
              + hstyle(1, 32, jc='center', before=0) + hstyle(2, 28, ind='<w:ind w:left="720" w:hanging="720"/>') + hstyle(3, 26, ind='<w:ind w:left="1440" w:hanging="1080"/>')
              + hstyle(4, 26, b=False, ind='<w:ind w:left="660"/>') + hstyle(5, 26, b=False, ind='<w:ind w:left="900"/>')
              + hstyle(1, 26, name='Heading1Small', outline=0, jc='center', before=0) +
              '<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="caption"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="35"/><w:qFormat/><w:pPr><w:spacing w:before="60" w:after="240"/><w:jc w:val="center"/></w:pPr><w:rPr><w:i/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>'
              '<w:style w:type="paragraph" w:styleId="TableText"><w:name w:val="Table Text"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="20" w:after="20" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr></w:style>'
              '<w:style w:type="paragraph" w:styleId="UCText"><w:name w:val="UC Text"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="20" w:after="20" w:line="240" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr><w:rPr><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>'
              '<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="60"/><w:ind w:left="1080" w:hanging="360"/><w:jc w:val="both"/></w:pPr></w:style>'
              f'<w:style w:type="paragraph" w:styleId="TOC1"><w:name w:val="toc 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="39"/><w:pPr><w:tabs>{tabs_r}</w:tabs><w:spacing w:after="100"/></w:pPr></w:style>'
              f'<w:style w:type="paragraph" w:styleId="TOC2"><w:name w:val="toc 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="39"/><w:pPr><w:tabs><w:tab w:val="left" w:pos="960"/>{tabs_r}</w:tabs><w:spacing w:after="100"/><w:ind w:left="300"/></w:pPr></w:style>'
              f'<w:style w:type="paragraph" w:styleId="TOC3"><w:name w:val="toc 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="39"/><w:pPr><w:tabs><w:tab w:val="left" w:pos="1440"/>{tabs_r}</w:tabs><w:spacing w:after="100"/><w:ind w:left="580"/></w:pPr></w:style>'
              f'<w:style w:type="paragraph" w:styleId="TOCFig"><w:name w:val="table of figures"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="99"/><w:pPr><w:tabs><w:tab w:val="left" w:pos="1200"/>{tabs_r}</w:tabs></w:pPr></w:style>'
              '<w:style w:type="paragraph" w:styleId="Header"><w:name w:val="header"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:i/></w:rPr></w:style>'
              '<w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:i/></w:rPr></w:style>'
              '</w:styles>')
    abs1 = '<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="-"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="1080" w:hanging="360"/></w:pPr><w:rPr><w:sz w:val="20"/></w:rPr></w:lvl></w:abstractNum>'
    abs2 = '<w:abstractNum w:abstractNumId="2"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="1080" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>'
    nums = ''.join(f'<w:num w:numId="{n}"><w:abstractNumId w:val="{a}"/>' + ('<w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride>' if a == 2 else '') + '</w:num>' for n, a in doc.numdefs)
    numbering = f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">{abs1}{abs2}{nums}</w:numbering>'
    settings = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:updateFields w:val="true"/><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>'
    W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
    header = f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr {W}><w:p><w:pPr><w:pStyle w:val="Header"/></w:pPr><w:r><w:t>Khóa luận tốt nghiệp chuyên ngành Kỹ thuật phần mềm</w:t></w:r></w:p></w:hdr>'
    names = ''.join(f'<w:p><w:pPr><w:pStyle w:val="Footer"/></w:pPr><w:r><w:t xml:space="preserve">{escape(n)} - {m}</w:t></w:r></w:p>' for n, m in MEMBERS)
    footer = (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr {W}><w:p><w:pPr><w:pStyle w:val="Footer"/><w:jc w:val="right"/></w:pPr>'
              '<w:r><w:rPr><w:i w:val="0"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:i w:val="0"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>'
              '<w:r><w:rPr><w:i w:val="0"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:i w:val="0"/></w:rPr><w:t>1</w:t></w:r><w:r><w:rPr><w:i w:val="0"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r></w:p>' + names + '</w:ftr>')
    footer2 = (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr {W}>' + names + '</w:ftr>')
    frame_hdr = (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr {W} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">'
                 '<w:p><w:pPr><w:spacing w:after="0"/></w:pPr><w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="1" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1">'
                 '<wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionV>'
                 '<wp:extent cx="7560000" cy="10692000"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="9000" name="Khung bia"/><wp:cNvGraphicFramePr/>'
                 '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
                 '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="9001" name="khung-bia.png"/><pic:cNvPicPr/></pic:nvPicPr>'
                 '<pic:blipFill><a:blip r:embed="rIdFrame"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="7560000" cy="10692000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>'
                 '</a:graphicData></a:graphic></wp:anchor></w:drawing></w:r></w:p></w:hdr>')
    frame_rels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                  '<Relationship Id="rIdFrame" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/khung-bia.png"/></Relationships>')
    empty_hdr = f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr {W}><w:p><w:pPr><w:spacing w:after="0"/></w:pPr></w:p></w:hdr>'
    ct = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
          '<Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="jpeg" ContentType="image/jpeg"/>'
          '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
          '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'
          '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>'
          '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>'
          + ''.join(f'<Override PartName="/word/header{k}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' for k in (1, 2, 3))
          + '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>'
          '<Override PartName="/word/footer2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>'
          '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>')
    rels_root = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                 '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
                 '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>')
    base = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/'
    rel = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
           f'<Relationship Id="rIdSty" Type="{base}styles" Target="styles.xml"/>', f'<Relationship Id="rIdNum" Type="{base}numbering" Target="numbering.xml"/>',
           f'<Relationship Id="rIdSet" Type="{base}settings" Target="settings.xml"/>', f'<Relationship Id="rIdHdr" Type="{base}header" Target="header1.xml"/>',
           f'<Relationship Id="rIdFtr" Type="{base}footer" Target="footer1.xml"/>', f'<Relationship Id="rIdFtr2" Type="{base}footer" Target="footer2.xml"/>', f'<Relationship Id="rIdHdr0" Type="{base}header" Target="header2.xml"/>',
           f'<Relationship Id="rIdHdrE" Type="{base}header" Target="header3.xml"/>']
    rel += [f'<Relationship Id="{i}" Type="{t}" Target="{g}"/>' for i, t, g in doc.rels]
    rel.append('</Relationships>')
    core = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">'
            f'<dc:title>{escape(TITLE_VN)}</dc:title><dc:creator>{escape(", ".join(n for n, _ in MEMBERS))}</dc:creator></cp:coreProperties>')
    # chỉ dùng dấu gạch ngang ngắn (-), không dùng – và — (yêu cầu của nhóm)
    fix = lambda t: t.replace('\u2013', '-').replace('\u2014', '-').replace('\u2212', '-')
    document, header, footer, core = fix(document), fix(header), fix(footer), fix(core)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml', ct); z.writestr('_rels/.rels', rels_root)
        z.writestr('word/document.xml', document); z.writestr('word/styles.xml', styles); z.writestr('word/numbering.xml', numbering)
        z.writestr('word/settings.xml', settings); z.writestr('word/header1.xml', header); z.writestr('word/footer1.xml', footer); z.writestr('word/footer2.xml', fix(footer2))
        z.writestr('word/header2.xml', frame_hdr); z.writestr('word/_rels/header2.xml.rels', frame_rels); z.writestr('word/header3.xml', empty_hdr)
        z.write(os.path.join(ROOT, 'anh', 'khung-bia.png'), 'word/media/khung-bia.png')
        z.writestr('word/_rels/document.xml.rels', ''.join(rel)); z.writestr('docProps/core.xml', core)
        for name, path in doc.media: z.write(path, 'word/media/' + name)
    print('Đã tạo:', OUT)
    print('hình:', doc.counter['fig'], '| bảng:', doc.counter['tab'], '| mục:', len(doc.toc))


main()
