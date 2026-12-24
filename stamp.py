# Run `python stamp.py` here before every publish. It tags each css/js link with a hash of
# the file, so a browser can never pair a new page with an old cached script.
import hashlib, re

page = open('index.html', encoding='utf-8', newline='').read()
tag = lambda f: hashlib.sha1(open(f, encoding='utf-8').read().encode()).hexdigest()[:8]
page = re.sub(r'"(js/\w+\.js|portfolio\.css)(\?v=\w+)?"', lambda m: f'"{m[1]}?v={tag(m[1])}"', page)
open('index.html', 'w', encoding='utf-8', newline='').write(page)
print(re.findall(r'[\w/.]+\?v=\w+', page))
