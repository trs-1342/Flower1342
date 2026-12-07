# Run against a local production build with Python Playwright.
from playwright.sync_api import sync_playwright
import os
origin=os.getenv('ORIGIN','http://127.0.0.1:4177')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(reduced_motion='reduce');p.set_default_timeout(4000)
 err=[];p.on('pageerror',lambda e:err.append(str(e)));p.on('console',lambda m:err.append(m.text+' '+str(m.location.get('url'))) if m.type=='error' else None)
 def click(label):p.get_by_role('button',name=label,exact=True).click()
 c=p.locator('canvas')
 for w,h in [(320,568),(390,735),(768,1024),(1440,900)]:
  p.set_viewport_size(dict(width=w,height=h));p.goto(origin);c.wait_for()
  if w==1440:p.screenshot(path='/tmp/desk.png')
  click('Görünüm');a=c.bounding_box();panel=p.locator('.panel').bounding_box()
  assert (panel['x']>=a['x']+a['width'] if w>=720 else panel['y']>=a['y']+a['height'])
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  click('Odaklan');assert p.get_by_role('button').count()==1;click('Odaktan çık')
 print('layouts passed')
 for name in ['Prizma','Çizgi Film','Piksel']:click(name);p.wait_for_timeout(180)
 click('Çim +');p.locator('input[type=range]').first.fill('6');p.wait_for_function('Math.max(document.querySelector("canvas").width,document.querySelector("canvas").height)===2048')
 p.locator('input[type=range]').first.fill('2');p.locator('input[type=range]').last.fill('0.8');p.locator('select').select_option('2')
 click('Ayarlar');click('Kart ekle');p.locator('select').first.select_option('3');p.get_by_label('İsim',exact=True).fill('Çağrı. 🌸');click('Paylaş');u=p.locator('input[readonly]').input_value();demo=p.locator('.panel a').get_attribute('href');print(demo)
 assert 'ağr' not in u and '%C3' not in u and '#1' in u,u
 p.goto(origin);p.goto(u);assert not p.locator('.dedication.heart').count();click('Sana bir not var Açmak için dokun');assert 'Çağrı. 🌸' in p.locator('.dedication.heart').inner_text();assert p.locator('.dedication.heart').is_disabled();click('Görünüm');assert p.locator('select').input_value()=='2';assert p.locator('input[type=range]').last.input_value()=='0.8';assert p.get_by_role('button',name='Çim ✓').count()
 p.goto(demo);assert 'Deniz' not in demo;p.locator('.envelope').click();assert 'Deniz' in p.locator('.dedication.confetti').inner_text();assert 'Doğum günün' in p.locator('.dedication.confetti').inner_text()
 p.goto(origin+'/f/rose/#style=opal&name=Deniz');assert p.locator('.signature').inner_text()=='Opal';assert 'Deniz' in p.locator('.dedication').inner_text()
 p.goto(origin+'/f/daisy/#birthday.Deniz');assert 'Deniz' in p.locator('.dedication.confetti').inner_text()
 p.goto(origin+'/f/lotus/');click('Ayarlar');p.get_by_label('Bakış açısı').select_option('2');p.wait_for_timeout(400);assert '#1' in p.url
 p.goto(p.url);click('Ayarlar');assert p.get_by_label('Bakış açısı').input_value()=='2'
 p.keyboard.press('Escape');p.locator('body').press('ArrowLeft');p.locator('body').press('+')
 click('Paylaş');assert p.locator('.qr svg').count()
 p.emulate_media(reduced_motion='no-preference');p.goto(origin+'/f/lotus/#wind=1&grass=1&speed=0');p.wait_for_timeout(2700);first=c.screenshot();p.wait_for_timeout(520);assert first!=c.screenshot()
 assert not err,err
 print('passed')
