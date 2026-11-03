# Lấy đúng khung viền trang bìa từ đồ án mẫu: xóa chữ và logo bên trong, chỉ giữ viền, xuất PNG.
import sys, pymupdf
src = sys.argv[1]
out = sys.argv[2]
d = pymupdf.open(src)
p = d[0]
W, H = p.rect.width, p.rect.height
inner = pymupdf.Rect(46, 46, W - 46, H - 46)
p.add_redact_annot(inner, fill=(1, 1, 1))
p.apply_redactions(images=2)
p.get_pixmap(dpi=200).save(out)
print('ok', out)
