import re, os, urllib.request

UA = ('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36')

CSS_URL = ('https://fonts.googleapis.com/css2?family=Amiri+Quran&'
           'family=Cairo:wght@400;600;700&display=swap')

os.makedirs('fonts', exist_ok=True)

req = urllib.request.Request(CSS_URL, headers={'User-Agent': UA})
css = urllib.request.urlopen(req, timeout=60).read().decode('utf-8')

urls = re.findall(r'url\((https://fonts\.gstatic\.com/[^)]+)\)', css)
print('font files:', len(urls))

mapping = {}
for u in dict.fromkeys(urls):
    name = u.split('/')[-1]
    if not name.endswith('.woff2'):
        name += '.woff2'
    path = os.path.join('fonts', name)
    if not os.path.exists(path):
        r = urllib.request.Request(u, headers={'User-Agent': UA})
        data = urllib.request.urlopen(r, timeout=60).read()
        open(path, 'wb').write(data)
    mapping[u] = name
    print(name, len(open(path, 'rb').read()))

for u, name in mapping.items():
    css = css.replace(u, name)

open('fonts/fonts.css', 'w', encoding='utf-8').write(css)
print('fonts.css bytes:', os.path.getsize('fonts/fonts.css'))
