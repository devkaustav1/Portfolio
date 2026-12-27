from v2 import *
import v2 as art,sys,os,multiprocessing as mp
def fx(i):
 global c
 art.F=i
 if 1<i<40:
  q=span(1,9)*(1-span(30,40))
  with g(214+60*sin(i/8),210-3*i,-13+5*sin(i*.2),q*(1+.15*sin(span(5,12)*pi))):
   rect(-173,-44,364,107,K);rect(-183,-54,365,109,W,K,4)
   rect(-174,-45,348,90,None,R,4)
   label(-157,14,34,'OUT OF OFFICE',R)
   if i<16:
    for j in range(5):
     with g(-120+j*62,-62,j*16-30):pol([(-3,0),(2,-42*(1-span(9,16))),(4,0)],K)
 if 74<i<124:
  p=span(74,88)*(1-span(112,124))
  with g(1010+47*sin((i-76)*.124),285-1.9*(i-80)+7*sin(i*.5),sin(i*.18)*9,p):
   a=span(85,107)
   if i<108:
    pol([(-33,5),(34,5),(106-49*a,264-230*a),(-103+52*a,264-230*a)],E)
    with g(0,190-195*a,32-115*a,1-.65*a):
     path('M-48-55 Q-71-67 -69-42 L-56 3 Q-51 14 -44 12 L44 12 Q55-4 40-5 L-34-7Z',K,B,3)
     path('M-54-49 L-46-13 L-43-17Z M-28-2 L32-2 L-27 1Z',W)
     rect(-10,10,12,32,K)
     line([(-42,53),(-4,39),(31,53)],K,6)
     line([(-4,39),(-3,55)],K,5)
     for j in [-41,-3,31]:ell(j,56,7,7,K)
     line([(-24,0),(-26,-15),(14,-15)],K,5)
   ell(0,-17,53,48,I,K,5);ell(0,-17,36,32,E,K,4)
   for a in (-1,1):
    with g(a*13,-22,a*29):ell(0,0,6,13,K)
   ell(0,0,103,27,V,K,5);ell(0,10,67,12,B)
   for j in range(7):ell(26*j-78,1-12*sin(pi*j/6),6,5,[Y,P,W][(j+i//4)%3])
   if 107<i<115:
    for j in range(5):
     with g(0,0,40+j*25):pol([(41,0),(107,1),(48,6)],I)
 if 228<=i<=233:
  with g(1038,262,0,1-span(228,235)):
   for j in range(7):
    with g(0,0,52*j):pol([(20,-2),(55,0),(20,3)],Y)
 if 315<i<379:
  u=span(315,324)*(1-span(368,379))
  x=308+47*sin(.22*(i-322))-369*span(354,379)
  y=15+581*span(315,354)-81*sin(span(354,366)*pi)-13*abs(sin(.52*i))*span(363,369)
  with g(x,y,8*cos(.22*(i-322))+27*span(354,360),.82*u):
   if i<359:
    with g(0,0,0,1,1-.95*span(349,359)):
     for xx in [-127,-50,50,127]:line([(xx,-174),(xx*.16,-9)],I,2)
     path('M-138-168 C-134-320 135-320 138-168 Q87-203 48-171 Q0-200 -48-171 Q-91-201 -138-168Z',R,K,4)
     path('M-89-183 Q-91-240 -32-278 Q-60-253 -48-171Z M91-183 Q91-240 32-278 Q60-253 48-171Z',W)
   with g(0,0,0,-1 if i>=358 else 1,1):
    path('M-52 7 C-42-12 -22-1 -16-5 C-48-79 54-90 45-23 Q46-7 24 2 Q68 16 37 40 Q22 58 -24 52 Q-82 47 -83-9Z',Y,K,4)
    path('M28-15 Q47-20 66-14 Q61 5 30-5Z M-62 16 Q-40 28 -20 15 Q17 16 -1 34 Q-33 55 -62 16Z','ff9824',K,3)
    with g(15,-34):
     pol([(-52,-6),(38,-6),(38,2),(32,2),(32,10),(26,10),(26,15),(13,15),(13,10),(8,10),(8,3),(0,3),(0,10),(-6,10),(-6,15),(-22,15),(-22,10),(-28,10),(-28,2),(-52,2)])
     for x in [-23,-16,13,20]:line([(x,-1),(x+5,5)],W,2.4)
def draw(i):
 global c
 part=1 if i<168 else 2
 off=(i if part==1 else i-168)*8294400
 with open(f'p{part}.bgra','rb') as src:
  src.seek(off);data=bytearray(src.read(8294400))
 surf=ca.ImageSurface.create_for_data(data,ca.FORMAT_ARGB32,1920,1080)
 c=art.c=ca.Context(surf);c.scale(1.5,1.5);fx(i);surf.flush()
 if len(sys.argv)>1:return Image.frombytes('RGB',(1920,1080),bytes(data),'raw','BGRX').resize((368,207))
 with open(f'new{part}.bgra','r+b') as f:
  f.seek(off);f.write(data)
if __name__=='__main__':
 if len(sys.argv)>1:
  out=Image.new('RGB',(1104,828))
  for k,i in enumerate([8,19,28,85,92,104,229,329,343,352,359,367]):out.paste(draw(i),(368*(k%3),207*(k//3)))
  out.save('/tmp/preview3.jpg',quality=92)
 else:
  with mp.Pool(4) as p:p.map(draw,[*range(2,40),*range(75,124),*range(228,234),*range(316,379)])
