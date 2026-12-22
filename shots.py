import sys
from playwright.sync_api import sync_playwright
U='file:///home/claude/preciopagado/bundle.html'
with sync_playwright() as p:
  b=p.chromium.launch();errs=[]
  pg=b.new_page(viewport={'width':1366,'height':860});pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(U);pg.wait_for_timeout(3800);pg.screenshot(path='r1.png')
  pg.emulate_media(reduced_motion='reduce');pg.goto(U);pg.wait_for_timeout(800);pg.screenshot(path='rfull.png',full_page=True)
  pg.goto(U+'#embrague');pg.wait_for_timeout(600);pg.fill('input[inputmode=decimal]','1350');pg.wait_for_timeout(700);pg.screenshot(path='r3.png')
  m=b.new_page(viewport={'width':390,'height':844},reduced_motion='reduce');m.goto(U);m.wait_for_timeout(900);m.screenshot(path='rm.png',full_page=True)
  print('errs',errs)
