"""berkaycelik.net · İngilizce sayfaları ve site haritasını üretir.

Kaynak, kök klasördeki iki dilli Türkçe sayfalardır (<span data-tr>…</span><span data-en>…</span>).
Bu betik her sayfanın yalnızca İngilizce metni içeren kopyasını en/ klasörüne yazar,
Türkçe sayfalardaki hreflang satırlarını günceller ve sitemap.xml'i yeniden oluşturur.

Bir sayfayı düzenledikten sonra çalıştırın:  python tools/build_en.py
en/ klasöründeki dosyaları elle düzenlemeyin; her çalıştırmada yeniden yazılır.
"""
import datetime
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://berkaycelik.net/"
PAGES = ["index.html", "uygulamalar.html", "gunluk.html", "hakkimda.html",
         "kosullar.html", "iletisim.html", "karun-gizlilik.html"]

# Yalnızca Türkçe yazılmış görsel metinleri (alt, aria-label)
ATTR_EN = {
    "AnadilimGibi simgesi": "AnadilimGibi icon",
    "AnadilimGibi ana ekranı": "AnadilimGibi home screen",
    "Memora hatırlatıcı panosu": "Memora reminder board",
    "Göz Konforu menüsü": "Göz Konforu menu",
    "Metin Dinleyici okuma ekranı": "Metin Dinleyici reading screen",
    "Tez Denetçi bulgular ekranı": "Tez Denetçi findings screen",
    "Tını çalar penceresi": "Tını player window",
    "Clicks sayaç penceresi": "Clicks counter window",
    "KARUN izleme listesi": "KARUN watchlist",
    "KaloriBank ana ekranı": "KaloriBank home screen",
    ": ekran görüntülerini aç": ": open screenshots",
    "Ekran görüntüsü": "Screenshot",
    "Kapat": "Close",
    "Önceki": "Previous",
    "Sonraki": "Next",
}

GENERATED = "<!-- Bu dosya tools/build_en.py ile üretilir; düzenlemeyin. Kaynak: ../{page} -->\n"


def url(page, en):
    path = "" if page == "index.html" else page
    return SITE + ("en/" if en else "") + path


def hreflang_block(page):
    return (f'<link rel="alternate" hreflang="tr" href="{url(page, False)}">\n'
            f'<link rel="alternate" hreflang="en" href="{url(page, True)}">\n'
            f'<link rel="alternate" hreflang="x-default" href="{url(page, False)}">')


HREFLANG_RE = re.compile(r'(?:<link rel="alternate" hreflang="[^"]+" href="[^"]*">\n?)+')


def set_hreflang(html, page):
    if HREFLANG_RE.search(html):
        return HREFLANG_RE.sub(hreflang_block(page) + "\n", html, count=1)
    # hreflang satırı olmayan sayfa (ör. noindex): kanonik adresin altına ekle
    return re.sub(r'(<link rel="canonical"[^>]*>\n)', lambda m: m.group(1) + hreflang_block(page) + "\n", html, count=1)


def strip_spans(html, attr):
    """<span data-tr>…</span> bloklarını (iç içe span'lar dahil) siler."""
    open_tag = f"<span {attr}>"
    out, i = [], 0
    while True:
        j = html.find(open_tag, i)
        if j < 0:
            out.append(html[i:])
            return "".join(out)
        out.append(html[i:j])
        depth, k = 0, j
        for m in re.compile(r"<span\b|</span>").finditer(html, j):
            depth += 1 if m.group(0) == "<span" else -1
            if depth == 0:
                k = m.end()
                break
        else:
            raise ValueError(f"Kapanmayan span: {html[j:j + 80]!r}")
        i = k


def unwrap_spans(html, attr):
    """<span data-en>X</span> → X (iç içe span'lara dokunmadan)."""
    open_tag = f"<span {attr}>"
    while True:
        j = html.find(open_tag, 0)
        if j < 0:
            return html
        depth = 0
        for m in re.compile(r"<span\b|</span>").finditer(html, j):
            depth += 1 if m.group(0) == "<span" else -1
            if depth == 0:
                html = html[:j] + html[j + len(open_tag):m.start()] + html[m.end():]
                break
        else:
            raise ValueError(f"Kapanmayan span: {html[j:j + 80]!r}")


def to_en(html, page):
    h = html.replace('<html lang="tr">', '<html lang="en">', 1)
    h = h.replace("<body>", '<body class="en">', 1)

    # Başlık ve açıklama
    m = re.search(r'<title data-en="([^"]*)">[^<]*</title>', h)
    title_en = m.group(1)
    h = h.replace(m.group(0), f"<title>{title_en}</title>")
    m = re.search(r'<meta name="description" data-en="([^"]*)" content="[^"]*">', h)
    desc_en = m.group(1)
    h = h.replace(m.group(0), f'<meta name="description" content="{desc_en}">')

    # Kanonik adres ve Open Graph
    h = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{url(page, True)}">', h)
    h = re.sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{url(page, True)}">', h)
    h = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{title_en}">', h)
    h = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{desc_en}">', h)
    h = h.replace('<meta property="og:locale" content="tr_TR">', '<meta property="og:locale" content="en_US">')
    h = h.replace('<meta property="og:locale:alternate" content="en_US">', '<meta property="og:locale:alternate" content="tr_TR">')

    # Dil düğmeleri
    h = h.replace('<button id="btn-tr" class="on"', '<button id="btn-tr"')
    h = h.replace('<button id="btn-en"', '<button id="btn-en" class="on"')

    # Metin: Türkçe span'lar çıkar, İngilizceler açılır
    h = strip_spans(h, "data-tr")
    h = unwrap_spans(h, "data-en")
    def tr_attr(m):
        v = m.group(2)
        for tr, en in ATTR_EN.items():
            v = v.replace(tr, en)
        return f'{m.group(1)}="{v}"'
    h = re.sub(r'\b(alt|aria-label)="([^"]*)"', tr_attr, h)

    # en/ klasöründen ortak dosyalara giden yollar
    h = re.sub(r'((?:href|src)=")assets/', r"\1../assets/", h)
    h = re.sub(r'data-shots="([^"]*)"',
               lambda m: 'data-shots="' + "|".join("../" + s for s in m.group(1).split("|")) + '"', h)

    if "data-tr" in h or "<span data-en>" in h:
        raise ValueError(f"{page}: dönüştürülmemiş dil etiketi kaldı")
    return h.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n" + GENERATED.format(page=page), 1)


def sitemap(indexed):
    today = datetime.date.today().isoformat()
    rows = []
    for page in indexed:
        for en in (False, True):
            rows.append(
                "  <url>\n"
                f"    <loc>{url(page, en)}</loc>\n"
                f'    <xhtml:link rel="alternate" hreflang="tr" href="{url(page, False)}"/>\n'
                f'    <xhtml:link rel="alternate" hreflang="en" href="{url(page, True)}"/>\n'
                f'    <xhtml:link rel="alternate" hreflang="x-default" href="{url(page, False)}"/>\n'
                f"    <lastmod>{today}</lastmod>\n"
                "  </url>")
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
            + "\n".join(rows) + "\n</urlset>\n")


def main():
    (ROOT / "en").mkdir(exist_ok=True)
    indexed = []
    for page in PAGES:
        src = ROOT / page
        html = src.read_text(encoding="utf-8")
        tr = set_hreflang(html, page)
        if tr != html:
            src.write_text(tr, encoding="utf-8", newline="\n")
        (ROOT / "en" / page).write_text(to_en(tr, page), encoding="utf-8", newline="\n")
        if 'name="robots" content="noindex"' not in tr:
            indexed.append(page)
        print("ok", page, "-> en/" + page)
    (ROOT / "sitemap.xml").write_text(sitemap(indexed), encoding="utf-8", newline="\n")
    print("ok sitemap.xml:", len(indexed) * 2, "adres")


if __name__ == "__main__":
    main()
