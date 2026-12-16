# Rebuilds website/{location,buy,sell}/ and sitemap.xml from website/index.html.
# Run from the project root after changing the home page: python tools/build-city-pages.py
import re, json, os, glob, datetime
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'website'))

# slug: approx road km from Patna, district line, local areas, nearby slugs
D = {
 'muzaffarpur': (75, 'the main commercial centre of north Bihar, known for its Shahi litchi', 'Mithanpura, Brahmpura, Ahiyapur and Kanti', 'hajipur bochahan sitamarhi'),
 'darbhanga': (140, 'the cultural centre of Mithila', 'Laheriasarai, Benta, Donar and Bahadurpur', 'madhubani samastipur muzaffarpur'),
 'samastipur': (100, 'a major railway division town on the Burhi Gandak', 'Tajpur, Rosera, Dalsinghsarai and Pusa', 'darbhanga begusarai muzaffarpur'),
 'begusarai': (125, 'the industrial district that is home to the Barauni refinery', 'Barauni, Teghra, Bakhri and Bachhwara', 'samastipur munger bhagalpur'),
 'sitamarhi': (135, 'a town near the Nepal border associated with the birth of Sita', 'Dumra, Pupri, Bairgania and Sursand', 'muzaffarpur madhubani east-champaran'),
 'madhubani': (170, 'the home of Madhubani painting', 'Jhanjharpur, Jaynagar, Benipatti and Rajnagar', 'darbhanga sitamarhi saharsa'),
 'bettiah': (200, 'the headquarters of West Champaran', 'Narkatiaganj, Chanpatia, Majhaulia and Lauriya', 'west-champaran motihari gopalganj'),
 'motihari': (150, 'the headquarters of East Champaran, linked to the Champaran Satyagraha', 'Raxaul, Sugauli, Chakia and Areraj', 'east-champaran bettiah muzaffarpur'),
 'kishanganj': (330, 'the north-eastern district known for its tea gardens', 'Bahadurganj, Thakurganj and Kochadhaman', 'purnia katihar'),
 'patna': (0, 'the state capital and the city where our showroom is located', 'Raja Bazar, Bailey Road, Kankarbagh, Boring Road, Danapur and Patna City', 'khagaul hajipur jehanabad'),
 'gaya': (105, 'the city known for the Vishnupad temple and nearby Bodh Gaya', 'Bodh Gaya, Manpur, Sherghati and Tekari', 'jehanabad nawada aurangabad'),
 'ara': (60, 'the headquarters of Bhojpur district', 'Jagdishpur, Koilwar, Piro and Sandesh', 'buxar arwal patna'),
 'nawada': (115, 'a south Bihar district bordering Jharkhand', 'Rajauli, Hisua and Warisaliganj', 'gaya nalanda sheikhpura'),
 'aurangabad': (145, 'a district on the Grand Trunk Road', 'Daudnagar, Obra, Rafiganj and Nabinagar', 'gaya rohtas arwal'),
 'nalanda': (90, 'the district of the ancient Nalanda university, headquartered at Bihar Sharif', 'Bihar Sharif, Rajgir, Hilsa and Harnaut', 'patna nawada sheikhpura'),
 'jehanabad': (50, 'a district town on the Patna to Gaya route', 'Makhdumpur, Ghosi and Kako', 'gaya arwal patna'),
 'khagaul': (12, 'a railway town next to Danapur, within greater Patna', 'Danapur, Phulwari Sharif and Saguna More', 'patna hajipur ara'),
 'bhagalpur': (235, 'the silk city on the Ganga', 'Tilkamanjhi, Sabour, Nathnagar, Sultanganj and Kahalgaon', 'munger purnia katihar'),
 'purnia': (300, 'the main trading centre of the Seemanchal region', 'Gulabbagh, Banmankhi, Kasba and Dhamdaha', 'katihar kishanganj madhepura'),
 'katihar': (285, 'an important railway junction in eastern Bihar', 'Barsoi, Manihari and Korha', 'purnia bhagalpur kishanganj'),
 'saharsa': (215, 'the headquarters of the Kosi division', 'Simri Bakhtiyarpur, Sonbarsa and Nauhatta', 'madhepura madhubani begusarai'),
 'madhepura': (245, 'a Kosi region district town', 'Murliganj, Uda Kishanganj and Singheshwar', 'saharsa purnia'),
 'munger': (180, 'a historic fort town on the Ganga, known for the Bihar School of Yoga', 'Jamalpur, Haveli Kharagpur and Tarapur', 'bhagalpur jamui begusarai'),
 'jamui': (165, 'a hilly district in south-east Bihar', 'Jhajha, Sikandra and Gidhaur', 'munger sheikhpura nawada'),
 'buxar': (130, 'a Ganga-side town on the Uttar Pradesh border, site of the 1764 battle', 'Dumraon, Brahmpur and Rajpur', 'ara rohtas'),
 'siwan': (135, 'a west Bihar district with many families working abroad', 'Maharajganj, Mairwa and Barharia', 'gopalganj chapra'),
 'chapra': (75, 'the headquarters of Saran district', 'Revelganj, Marhaura, Sonpur and Dighwara', 'siwan hajipur ara'),
 'hajipur': (20, 'the headquarters of Vaishali district, across the Ganga from Patna and known for its bananas', 'Industrial Area, Mahnar, Lalganj and Mahua', 'patna muzaffarpur chapra'),
 'bochahan': (85, 'a block of Muzaffarpur district', 'Sharfuddinpur and the Darbhanga road side of Muzaffarpur', 'muzaffarpur darbhanga sitamarhi'),
 'gopalganj': (175, 'a north-west Bihar district known for the Thawe temple', 'Thawe, Mirganj, Barauli and Hathua', 'siwan bettiah chapra'),
 'west-champaran': (200, 'the district home to Valmiki Tiger Reserve', 'Bettiah, Bagaha, Narkatiaganj and Ramnagar', 'bettiah east-champaran gopalganj'),
 'east-champaran': (150, 'the district headquartered at Motihari', 'Motihari, Raxaul, Areraj and Dhaka', 'motihari west-champaran sitamarhi'),
 'arwal': (65, 'a small district on the Son river', 'Kurtha, Kaler and Karpi', 'jehanabad aurangabad ara'),
 'rohtas': (160, 'the district of Rohtasgarh fort, headquartered at Sasaram', 'Sasaram, Dehri-on-Sone, Bikramganj and Nokha', 'aurangabad buxar ara'),
 'sheikhpura': (120, 'a compact south-central Bihar district', 'Barbigha, Ariari and Chewara', 'nalanda nawada jamui'),
}

def rd(f): return open(f, encoding='utf-8-sig', newline='').read()
def wr(f, s): open(f, 'w', encoding='utf-8', newline='').write(s)
SITE = 'https://www.okmotors.in'
home = rd('index.html')
sell = rd('pages/sell.html')
names = {c['slug']: c['name'] for c in json.loads(rd('location-bihar-cities.json')) if c['slug'] in D}

# sell form, its script and its styles (without the rules that would restyle the home hero)
start = sell.index('<div class="sell-hero-section sell-hero">')
sell_form = sell[start:sell.index('<div id="reviewModal"', start)].rstrip()
sell_form += '\n    </div>\n    '  # close .sell-hero-section
sell_js = next(m for m in re.findall(r'<script>.*?</script>', sell, re.S) if 'sell-bike-form' in m and 'getElementById' in m)
wr('css/sell-form.css', re.sub(r'(?m)^[ \t]*\.(hero-section|nav-links|login-btn)[^{}]*\{[^{}]*\}', '', rd('css/sell.css')))

KINDS = {
    'location': ('second-hand-bikes-{}', 'Second Hand Bikes in {}', 'Second Hand Bikes &amp; Cars',
                 'Buy and sell second hand bikes in {name}, Bihar. Inspected used bikes and cars for buyers in {areas}, with finance and RC transfer help.'),
    'buy': ('buy-second-hand-bike-in-{}', 'Buy Second Hand Bike in {}', 'Buy Second Hand Bikes',
            'Buy a second hand bike in {name}, Bihar. Inspected used bikes with prices and EMI options for buyers in {areas}.'),
    'sell': ('sell-second-hand-bike-in-{}', 'Sell Second Hand Bike in {}', 'Sell Your Bike',
             'Sell your old bike in {name}, Bihar. Check its resale value online and send details to Ok Motors. For sellers in {areas}.'),
}

def build(kind, slug):
    name = names[slug]
    km, about, areas, near = D[slug]
    pattern, heading, hero, desc = KINDS[kind]
    path = pattern.format(slug)
    url = f'{SITE}/{path}'
    title = f'{heading.format(name)} | Ok Motors'
    desc = desc.format(name=name, areas=areas)
    s = home
    def sub(p, r):
        nonlocal s
        s, n = re.subn(p, lambda m: r, s, count=1, flags=re.S)
        assert n == 1, (kind, p)
    sub(r'<title>.*?</title>', f'<title>{title}</title>')
    kw = f'{heading.format(name).lower()}, used bike {name}, second hand bike price {name}'
    for attr, value in [('name="description"', desc), ('name="keywords"', kw), ('property="og:title"', title),
                        ('property="og:description"', desc), ('name="twitter:title"', title),
                        ('name="twitter:description"', desc), ('property="og:url"', url), ('name="twitter:url"', url)]:
        sub(rf'<meta\s+{attr}\s+content="[^"]*"\s*/>', f'<meta {attr} content="{value}" />')
    sub(r'<link\s+rel="canonical"\s+href="[^"]*"\s*/>', f'<link rel="canonical" href="{url}" />')
    sub(r'"position":\s*2,\s*"name":\s*"Inventory",\s*"item":\s*"[^"]*"', f'"position": 2, "name": "{heading.format(name)}", "item": "{url}"')
    s = re.sub(r'\s*,\s*\{\s*"@type":\s*"ListItem",\s*"position":\s*3,.*?\}', '', s, count=1, flags=re.S)
    sub(r'<span class="hero-title-line1"\s*>.*?</span\s*>', f'<span class="hero-title-line1">{hero}</span>')
    sub(r'<span class="hero-title-line2"\s*>.*?</span\s*>', f'<span class="hero-title-line2">in {name}</span>')
    sub(r'<p class="hero-subtitle"\s*>.*?</p\s*>', f'<p class="hero-subtitle">{desc}</p>')
    s = re.sub(r'used\s+bikes\s+in\s+Patna', f'used bikes for {name} buyers', s)
    s = re.sub(r'used\s+cars\s+in\s+Patna', f'used cars for {name} buyers', s)

    where = ('Our showroom is at Pillar No. 53, Bailey Road, Raja Bazar, Patna.' if slug == 'patna'
             else f'{name} is about {km} km by road from our Patna showroom on Bailey Road, so check availability on phone or WhatsApp before you travel.')
    other = ''.join(f'<a href="/{p.format(slug)}">{h.format(name)}</a> · ' for k, (p, h, *_) in KINDS.items() if k != kind)
    links = ', '.join(f'<a href="/{pattern.format(n)}">{names[n]}</a>' for n in near.split())
    block = f"""<section class="city-about" style="max-width: 900px; margin: 0 auto; padding: 48px 5%; color: #000; line-height: 1.7">
      <h2 style="color: black">{heading.format(name)}</h2>
      <p>{name} is {about}. We serve buyers and sellers from {areas}.</p>
      <p>{where} Call <a href="tel:+917280012222">+91 72800 12222</a> or <a href="https://wa.me/917280012222">message us on WhatsApp</a>.</p>
      <p>{other}<a href="/locations-bihar">All Bihar locations</a></p>
      <p><strong>Nearby:</strong> {links}</p>
    </section>
    """
    anchor = r'<section class="services-section"'
    assert len(re.findall(anchor, s)) == 1
    if kind == 'sell':
        # sell form sits right under the hero
        first = '<section class="featured-bikes-section">'
        assert first in s
        s = s.replace(first, sell_form + first)
        s = s.replace('</head>', '<link rel="stylesheet" href="/css/sell-form.css" />\n  </head>', 1)
        s = s.replace('</body>', sell_js + '\n</body>', 1)
    s = s.replace(anchor, block + anchor)
    if kind == 'buy':
        s = s.replace('</head>', '<style>.featured-cars-section{display:none}</style>\n  </head>', 1)
    wr(f'{kind}/{path}.html', s)
    return url

urls = [f'{SITE}/'] + [f'{SITE}/{os.path.basename(f)[:-5]}' for f in sorted(glob.glob('pages/*.html'))
                       if 'vehicledetail' not in f]
for kind in KINDS:
    urls += [build(kind, slug) for slug in names]
today = datetime.date.today().isoformat()
wr('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
   + ''.join(f'  <url><loc>{u}</loc><lastmod>{today}</lastmod></url>\n' for u in urls) + '</urlset>\n')
print(len(names) * 3, 'city pages,', len(urls), 'sitemap URLs')
