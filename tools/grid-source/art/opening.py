import os
os.environ['OPENBLAS_NUM_THREADS']='1'
from math import *
import numpy as np,random,re,sys,functools
try: import cairo as ca
except ImportError: import cairocffi as ca
from scipy.interpolate import PchipInterpolator
from PIL import Image
from contextlib import contextmanager
K='0b0b0f'; W='fffaf0'; G='bab9b5'; L='e5e3dc'; R='ef3f2f'; N='04133d'; B='030823'; V='6754ff'; P='fa477d'; E='00f582'; Y='ffce00'; D='39393d'; I='fff7e4'; T='f83243'
def mix(a,b,u):return a+(b-a)*u
def sat(x):return min(1,max(0,x))
def sm(x):u=sat(x);return u*u*(3-2*u)
def s(a,b):return sm((t-a)/(b-a))
@functools.lru_cache(None)
def curve(arr):
 a=np.array(arr);return PchipInterpolator(a[:,0],a[:,1:])
def key(*arr):return curve(arr)(max(arr[0][0],min(arr[-1][0],t)))
def k(*a):return key(*zip(a[0::2],a[1::2]))[0]
@functools.lru_cache(None)
def rgb(cl):return tuple(x/255 for x in bytes.fromhex(cl))
def color(cl):
 if isinstance(cl,str):c.set_source_rgb(*rgb(cl))
 else:c.set_source(cl)
@contextmanager
def g(x=0,y=0,r=0,z=1,h=None):
 c.save();c.translate(x,y);c.rotate(r*pi/180);c.scale(z,z if h is None else h);yield;c.restore()
def paint(f=K,l=None,w=2):
 if f:color(f);c.fill_preserve() if l else c.fill()
 if l:color(l);c.set_line_width(w);c.stroke()
def rect(x,y,w,h,f=K,l=None,b=2):c.rectangle(x,y,w,h);paint(f,l,b)
def ell(x,y,a,b,f=K,l=None,w=2):
 if a<=0 or b<=0:return
 with g(x,y,0,a,b):c.arc(0,0,1,0,tau)
 paint(f,l,w)
def pol(p,f=K,l=None,w=2):
 c.move_to(*p[0])
 for xy in p[1:]:c.line_to(*xy)
 c.close_path();paint(f,l,w)
def line(p,f=K,w=2):
 c.move_to(*p[0])
 for xy in p[1:]:c.line_to(*xy)
 paint(None,f,w)
@functools.lru_cache(1000)
def pathcompile(d):
 a=iter(re.findall(r'[MLCQZ]|-?[\d.]+',d));return [(op,[float(next(a)) for i in range(dict(M=2,L=2,C=6,Q=4,Z=0)[op])])for op in a]
def path(d,f=K,l=None,w=2):
 for op,v in pathcompile(d):
  if op=='M':c.move_to(*v)
  elif op=='L':c.line_to(*v)
  elif op=='Q':
   x,y=c.get_current_point();a,b,u,j=v;c.curve_to((x+2*a)/3,(y+2*b)/3,(u+2*a)/3,(j+2*b)/3,u,j)
  elif op=='C':c.curve_to(*v)
  else:c.close_path()
 paint(f,l,w)
def dots(cl,sz=6,rad=1):
 a=ca.ImageSurface(ca.FORMAT_ARGB32,sz,sz);cc=ca.Context(a);cc.set_source_rgb(*rgb(cl))
 for i in (.25,.75):cc.arc(i*sz,i*sz,rad,0,tau);cc.fill()
 p=ca.SurfacePattern(a);p.set_extend(ca.EXTEND_REPEAT);return p
def head(pitch):
 with g(-2,-78,pitch):
  path('M-29-12 Q-38-40 -14-46 Q25-56 30-28 L24-1 Q34-9 33 2 Q30 12 22 12 L21 18 Q13 25 -7 29 Q-24 32 -26 21 L-28 3Z',W,K,2.2)
  path('M19-27 L24-8 L18 1 L21 11 L8 18 L-24 22 Q-17 32 -5 28 L22 17 L25 11 Q35 6 30-1 L24 2Z',G)
  path('M-26-5 C-28-26 -19-34 -7-34 Q9-34 16-29 L21-16 L23 0 L26-3 C30-17 33-27 24-37 Q10-51 -3-47 Q-15-51 -19-44 Q-39-43 -32-21Z')
  path('M-32-20 Q-41-37 -25-41 Q-42-39 -32-20 M-20-39 Q-14-53 3-50 Q-16-50 -20-39 M-25-38 Q-28-45 -22-48 Q-26-43 -19-41')
  for j in range(7):
   with g(j*2-3,j*1.02):path('M-25-34 Q-17-47 0-44 Q-18-46 -25-34',G if j%3==0 else '66666b')
  for j in range(8):
   with g(0,2*j):path('M1-44 Q21-43 28-29 Q24-40 1-44','79797c' if j%3 else G)
  path('M25 5 Q29-5 31 1 Q29 0 29 5 L25 9Z')
  path('M-26 12 Q-22 23 -18 24 Q-10 28 0 23 L16 14 L21 3 L22 16 Q22 20 5 26 Q-10 33 -21 27 Q-27 24 -26 12')
  path('M-24 17 Q-16 9 -11 13 Q-6 10 2 17 Q-11 14 -12 16 Q-15 14 -24 17',D)
  for i in range(26):
   x=-24+i*1.73;y=27-.021*(x+10)**2
   line([(x,y-3-i%4),(x+1,y+1)],K,.66)
  path('M-14 3 L-18 9 L-13 10',None,'828182',.85)
  # browline spectacles
  path('M-33-9 Q-27-12 -16-10 L-17-1 Q-18 4 -25 3 Q-32 4 -33-9 M-10-9 Q0-12 13-10 L10-1 Q9 4 -2 4 Q-9 4 -10-9',W,D,.95)
  path('M-34-10 Q-25-14 -15-11 L-11-11 Q-3-15 15-12 L26-8 L25-5 L14-8 L12-4 L10-8 Q-4-11 -9-7 L-10-4 L-12-8 L-15-8 L-17-4 L-18-8 Q-24-10 -31-8 L-32-5Z',R,'7e1014',.45)
  path('M-4-7 L0-7 L-6 1Z M-27-7 L-23-7 L-29 0Z',L)
def seg(a,b):
 x,y=a;u,v=b;return x,y,degrees(atan2(x-u,v-y)),hypot(x-u,y-v)
def limb(a,b,typ,sc=1):
 x,y,r,le=seg(a,b);sz=[102,96,62,52][typ]
 with g(x,y,r,sc,max(.05,le/sz)):
  if typ==0:
   path('M-22-4 Q-4-19 21-5 L23 20 L17 72 L20 85 L15 103 Q3 113 -16 104 L-21 76 L-22 22Z',D,K,3)
   path('M-21 2 L16 0 L-11 13 L8 8 L-14 26 L-7 39 L-15 95 L-21 72Z M15 59 L15 78 L-5 94Z')
   path('M-13 21 L16 10 L12 15 L-5 20 L13 19 L5 30 L-9 76 L-3 28Z M16 79 L12 99 L-5 96Z','66656a')
   line([(15,26),(10,60),(15,47)],'8d8c90',.9)
  elif typ==1:
   path('M-16-5 L0-10 L16-4 L20 14 L16 51 L12 73 L16 84 L12 99 L-15 99 L-16 88 L-14 80 L-18 22Z',D,K,3)
   path('M-16-5 L12-5 L-5 5 L13 3 L-9 19 L-13 39 L-17 27Z M-17 35 L-9 64 L7 80 L-8 73 L12 91 L-15 86Z M17 22 L6 66 L12 76Z')
   path('M14 7 L9 21 L4 14 L-9 45 L-4 16Z M11 85 L-10 80 L6 88Z','747477')
  elif typ==2:
   path('M-15 1 Q-12-13 4-12 Q17-11 18 1 L16 31 L20 40 L16 46 L19 52 L15 61 L-16 62 L-20 52 L-16 44 L-19 39Z',W,K,2.6)
   path('M-15 0 L-8 19 L-10 33 L8 26 L-11 40 L7 39 L-9 46 L-14 53 L-19 39Z M16 9 L12 32 L2 36 L16 33Z',G)
   path('M-14 27 L-12 37 L5 30 L-11 41 L3 44 L-15 45Z M16 31 L8 40 L16 36Z')
   path('M-19 53 Q1 46 17 49 L19 59 Q1 55 -18 63Z',L,K,2)
   path('M-16 57 L8 52 L-10 58Z')
  else:
   path('M-13-3 Q-14 13 -8 32 L-7 54 L8 54 L12 18 L12-3Z',W,K,2.4)
   path('M-12-3 L11-3 L-8 4 L-3 44 L-7 43Z M10 5 L9 26 L5 31Z',G)
def shoe(a,r,flip):
 with g(*a,r,flip,1):
  path('M-15-5 L13-5 L15 12 L10 16 L-35 16 Q-42 15 -38 8 Q-35 4 -24 3Z',K,K,2)
  path('M-36 10 Q-35 5 -25 6 L-19 11 L-30 9Z M-20 4 L-13-2 L4 1 L-9 2 L-5 6Z M8 2 L12 2 L12 11Z','626266')
  line([(-36,13),(-13,14),(0,12),(12,13)],G,1)
  for j in range(3):line([(-19+3*j,4-j*2),(-13+3*j,6-j*2)],W,1)
def hand(b,r,side,grip,scale):
 with g(*b,r,side*scale,scale):
  if grip:
   path('M-8-2 L-10 7 L-8 15 L5 18 L11 9 L8-1Z',W,K,2)
   for i in range(3):line([(-7,5+i*3),(0,7+i*3)],K,1)
  else:
   path('M-7-3 L-12 7 L-16 14 Q-14 18 -8 12 L-7 22 L-6 31 Q-3 33 -3 27 L-3 18 L0 33 Q3 36 3 31 L2 18 L6 30 Q9 32 9 28 L7 15 L12 23 Q16 25 14 20 L9 8 L7-3Z',W,K,1.86)
   path('M-7 0 L-9 9 L-4 7 L-4 16 L1 13 L4 14 L-1 9Z',G)
   line([(-6,10),(-2,9),(1,13)],K,.82)
# motion in design units
def oldtrack():
 return key((0,882,320,.98,-6),(.19,856,341,.96,-21),(.51,695,238,.89,-39),(.86,599,295,1.17,-58),(1.18,618,350,1.66,-38),(1.54,560,382,4.45,-15),(1.7,548,352,4.7,-12),(1.9,570,140,2.15,-18),(2.12,619,67,.42,-30),(2.32,638,101,.26,-34),(2.6,668,161,.48,-39),(2.93,652,323,.71,-64),(3.29,609,380,.29,-106),(3.48,563,392,.55,-120),(3.92,566,383,1.8,-62),(4.15,744,333,1.13,-34),(4.39,661,347,.4,-22),(4.7,565,354,.64,-13),(5.04,704,350,.72,16),(5.34,670,352,.54,-14),(5.67,592,383,.88,-51),(5.97,636,326,.32,-97),(6.13,652,343,.52,-80),(6.42,690,403,.81,-14),(6.58,738,380,.68,6),(6.79,804,407,.66,4),(7.06,889,466,.69,-3),(7.24,915,513,.73,-22),(7.41,923,537,.76,-31),(7.69,921,515,.82,-26),(8,922,505,.86,-23))
def torso():
 path('M-50-45 Q-46-72 -29-73 L31-73 Q55-68 54-53 L58 28 L42 49 L-50 37Z',K,K,3)
 path('M-49-40 L-19-59 L-12-74 L16-73 L24-58 L48-45 L36 9 L41 32 L36 37 L39 46 L29 52 L-33 52 L-39 41 L-35 34 L-38 27 L-33 14Z',W,K,2.6)
 path('M-43-26 L-31-19 L-29 1 L-12 19 L-30 9 L-30 21 L-10 33 L-34 29 L-34 35 L-14 41 L16 40 L36 36 L35 49 L-31 49 L-38 39 L-35 33 L-37 28 L-33 12Z M39-24 L25-9 L25 16 L12 27 L33 18 L37 31 L33 9Z',G)
 path('M-35 14 L-13 24 L-28 21 L-24 24Z M-36 28 L-16 37 L-32 34Z M34 24 L16 32 L30 30 L24 33Z M29 14 L36 5 L32 15 L23 20Z M-35-8 L-23 10 L-32 2Z')
 for i in range(7):line([(-30+i*2,37+i*.6),(-23+i*2,43+i*.3)],D,.6)
 path('M-18-62 L-9-42 L6-52 L17-68 L-7-79Z',K)
 path('M-17-66 L-7-44 L-18-50 L-26-43Z M15-68 L-4-45 L6-49 L15-43 L22-58Z',W,K,1.8)
 line([(-5,-39),(-3,39)],G,1)
 for j in range(4):ell(-1,-29+18*j,1,1,D)
 for side in [-1,1]:
  with g(0,0,0,side,1):
   path('M22-60 Q40-46 32-5 L27 20 L36 42 L42 40 L35 18 Q54-39 36-53Z')
   path('M29-55 Q46-42 34 4 Q42-42 29-55','606065')
   rect(31,-16,10,8,G,K,1);rect(32,-14,8,4)
   line([(28,20),(19,44)],K,6)
 path('M-36 45 L37 45 L38 56 L-36 56Z')
 rect(-11,46,18,10,G,K,1.4);rect(-9,48,14,6)
 for a in (-29,24):rect(a,43,5,14,D,K,1)
 # pen and pocket
 path('M6-18 L28-19 L27 4 L18 10 L7 6Z',L,K,1.3)
 path('M8-11 L9 5 L18 9 L26 5 L13 3Z',G)
 path('M12-18 L12-30 Q12-36 16-36 Q20-36 20-30 L20-18Z',R,K,1.1)
 rect(14,-29,1,10,'ffb19a');line([(6,-18),(28,-19)],K,1.6);rect(14,-23,4,15,R,'991615',.5)
def tie():
 a=k(0,4,.22,18,.55,81,1,151,1.65,123,2.3,124,3.9,149,5.5,112,6.22,145,6.5,22,6.72,-6,7,25,7.27,3,7.49,-42,7.8,-22,8,-26)
 a+=sin(16*t)*7*s(.25,.75)*(1-s(6.3,7.4))
 path('M-15-49 L1-48 L-3-37 L-11-37Z')
 # trail as a twisting strip
 pts=[];q=[];x,y=-7,-41
 for i in range(19):
  v=i/18;f=radians(a*(.25+.75*sm(3*v))+sin(9*v-t*16)*v*(8+22*s(.35,1)*(1-s(6,7))))
  w=4+v*6 if i<18 else 0
  pts.append((x-w*cos(f),y-w*sin(f)));q.append((x+w*cos(f),y+w*sin(f)))
  x-=sin(f)*5.35;y+=cos(f)*5.35
 pol(pts+q[::-1],K,K,1)
 line([(mix(x,u,.2),mix(y,v,.2)) for (x,y),(u,v) in zip(pts[1:17],q[1:17])],D,1.4)
def baseposes():
 # elbow, hand each, knee and shoe each
 return key((0,-53,5,-65,56,52,7,50,58,-27,151,-39,243,22,151,30,244),
 (.2,-72,-3,-103,31,91,-16,132,7,-63,143,-90,216,-4,147,-40,234),
 (.53,-96,-66,-136,-104,102,-47,149,-65,-66,131,-22,214,56,146,137,180),
 (1,-102,-65,-149,-90,109,-51,152,-79,-65,132,-25,211,55,149,126,209),
 (1.82,-98,-53,-158,-48,104,-38,151,-73,-91,129,-57,207,53,146,106,227),
 (2.82,-94,-84,-141,-98,101,-63,141,-102,-58,146,-32,228,51,150,127,199),
 (3.46,-100,-29,-150,-54,82,-71,118,-107,-73,135,-28,190,70,129,92,201),
 (3.94,-94,-74,-125,-125,72,-1,109,22,-65,132,-37,186,47,144,122,187),
 (4.4,-98,-53,-141,-71,103,-28,155,-51,-53,148,-71,230,70,138,131,202),
 (4.83,-79,-88,-126,-114,101,-22,157,-13,-87,120,-55,212,47,148,69,234),
 (5.19,-100,-38,-155,-60,97,-65,151,-91,-43,144,-75,232,84,132,88,209),
 (5.56,-96,-89,-136,-126,92,-18,44,-8,-49,140,-15,207,44,146,100,217),
 (6.03,-77,-98,-100,-152,95,-13,54,17,-34,153,-46,237,33,154,72,236),
 (6.3,-101,-47,-114,-104,100,-51,107,-103,-56,145,-42,238,45,140,112,216),
 (6.54,-91,-69,-77,-115,90,-67,77,-115,-50,147,-104,216,25,137,-14,219),
 (6.86,-90,-59,-80,-111,91,-65,80,-111,-38,145,-53,235,23,149,49,240),
 (7.07,-89,-36,-100,-73,94,-34,100,-73,-40,150,-60,236,30,152,55,237),
 (7.23,-96,-23,-129,20,97,-46,139,-18,-95,114,-120,194,49,141,12,222),
 (7.43,-62,24,-84,89,108,-34,153,-54,-111,15,-147,138,22,143,39,205),
 (7.99,-50,25,-60,90,104,-5,151,18,-107,28,-130,155,28,147,80,213))
def hero():
 x,y,z,r=track()
 with g(x,y,r,z):
  u=poses().reshape(8,2)
  land=s(7.06,7.42);touch=s(6.97,7.08)
  legs=[]
  for j,side in enumerate([-1,1]):
   m,n=u[4+2*j:6+2*j].copy()
   # planted soles line up with ground
   n[1]=mix(n[1],((635-y)/z-16-n[0]*sin(radians(r)))/cos(radians(r)),touch)
   if j==1:
    m[1]=mix(m[1],((635-y)/z-16-m[0]*sin(radians(r)))/cos(radians(r)),land)
    n[0]+=land*64
    n[1]=mix(n[1],((635-y)/z-16-n[0]*sin(radians(r)))/cos(radians(r)),land)
   if t<.26:n[1]=mix(n[1],((635-y)/z-16-n[0]*sin(radians(r)))/cos(radians(r)),1-s(.19,.29))
   legs.append(((18*side,56),m,n))
  path('M-34 50 L32 50 L35 75 L0 89 L-34 72Z',D,K,3)
  for j in [1,0]:
   a,m,n=legs[j];limb(a,m,0);limb(m,n,1);shoe(n,mix(-r*.75-4,14+12*j,s(.23,.61)*(1-s(6.2,6.87)))-r*.25,1 if not j else -1)
  for j in [1,0]:
   if not j and J<245:continue
   side=j*2-1;a=(side*39,-39);m,b=u[j*2:j*2+2].copy()
   if not j:
    b[0]=mix(b[0],-61,land);b[1]=mix(b[1],((635-y)/z-25-b[0]*sin(radians(r)))/cos(radians(r)),land)
    m[1]=mix(m[1],(b[1]-39)*.5,land)
   if not j and F>360:
    m=fl(m,(-92,-63),offer());b=fl(b,(-141,-86),offer())
   reach=(s(3.52,3.91)*(1-s(3.92,4.23))) if not j else 0
   limb(a,m,2,1+.55*reach);limb(m,b,3,1+reach)
   an=seg(m,b)[2]
   if j:
    with g(*b,an):rect(-10,-11,20,8);ell(2,-7,6,6,G,K,1.5);ell(2,-7,3.5,3.5,K)
   hand(b,mix(an,46-r,land*(1-offer()) if not j else 0),side,6.26<t<7.13 or (j and 5.45<t<6.1) or (not j and (F<127 or F>383)),1+2.3*reach)
  torso();tie();head(k(0,9,.21,20,.58,19,1,32,1.52,38,2.4,19,3.6,17,3.92,33,4.45,-5,5.1,6,5.94,32,6.6,2,7.09,6,7.45,12,7.98,35)*-1 if t<.3 else k(.3,-9,1,18,1.7,-10,2.4,0,3.6,27,3.96,32,4.45,-5,5.1,6,5.94,32,6.6,2,7.09,6,7.45,8,7.98,32))
  if J<245:
   release=span(127,133)
   elbow=fl((-74,15),u[0],release)
   wrist5=fl((-53,62),u[1],release)
   limb((-43,-39),elbow,2)
   if J<232:
    with g(-41,20,-87,.484,.345):
     cover(0)
   limb(elbow,wrist5,3)
   if J<232:
    with g(*wrist5):
     path('M-8 2 Q-8-3 -3-8 L6-16 Q10-19 11-16 L8-10 L22-12 Q27-11 24-8 L15-5 L26-6 Q30-4 26-1 L16 1 L25 1 Q29 4 23 6 L16 7 L21 8 Q24 11 16 12 L3 12 Q-6 10 -8 2Z',W,K,1.7)
     path('M-7 1 Q0 9 18 8 L18 11 L4 11 Q-4 10 -7 1',G)
     line([(1,-1),(6,-7),(11,-8)],D,1)
   else:
    hand(wrist5,mix(-86,seg(elbow,wrist5)[2],span(127,133)),-1,False,1)
def frame(i,width=1280):
 global c,t,half,fine,F,J
 J=i
 F=float(fmap(J)) if J<312 else J-144
 t=float(timing(max(0,F))) if J>=72 else mix(.89+.085*sin(phase()*3)+.052*sin(phase()*7),.54,ramp())
 sur=ca.ImageSurface(ca.FORMAT_ARGB32,width,width*9//16);c=ca.Context(sur);c.scale(width/1280,width/1280);c.set_line_join(1);c.set_line_cap(1)
 half=dots('747477',8,1.55);fine=dots('89878b',5,.7)
 scene()
 if width==1920:return sur
 return Image.frombuffer('RGBA',(width,width*9//16),sur.get_data(),'raw','BGRa',0,1)
def pt(r,a):return (r*cos(a),r*sin(a))
def fl(a,b,u):return tuple(mix(x,y,u) for x,y in zip(a,b))
def tower(x,y,w,h,side,rng,fade=False):
 a=(x,y);b=(x+w*.69,y-15*side);d=(x+w,y+3)
 x0=(x-640)*.28
 def point(u,v):return (u[0]+x0*v,u[1]+v*h)
 for j,(A,C) in enumerate([(a,b),(b,d)]):
  pol([A,C,point(C,1),point(A,1)],[L,D][j]if not fade else [G,'949494'][j],D if fade else K,2)
  cols=6 if j==0 else 3
  nr=int(h/max(12,w/9))
  for i in range(nr):
   p,q=point(A,i/nr),point(C,i/nr);m,n=point(A,(i+.68)/nr),point(C,(i+.68)/nr)
   if not j:
    pol([p,q,n,m],D if fade else K)
    for u in range(cols):
     x1=u/cols;x2=(u+.13)/cols
     pol([fl(p,q,x1),fl(p,q,x2),fl(m,n,x2),fl(m,n,x1)],G)
     if rng.random()<.14:pol([fl(p,q,x2),fl(p,q,(u+1)/cols),fl(m,n,(u+1)/cols),fl(m,n,x2)],W)
   elif i%4!=1:line([m,n],G if i%3 else K,2)
 if not fade:
  rect(x+w*.15,y-19,w*.45,14,K)
  line([(x+w*.28,y-20),(x+w*.28,y-35-rng.random()*90)],K,2)
  line([a,b,d],W,2.3)
def city():
 rng=random.Random(31)
 rect(0,0,1280,720,L)
 with g(640,370,-4-19*s(.28,1)):
  rect(-1400,-1200,2800,1800,G);rect(-1400,-1200,2800,1800,fine)
  ell(-179,-184,175,175,W)
  for j in range(31):
   x,y=rng.uniform(-990,500),rng.uniform(-290,25)
   pol([(x,y),(x+220,y-5),(x+410,y),(x+93,y+2)],L)
  for j in range(11):
   x,y=rng.uniform(-340,-100),rng.uniform(-300,-170)
   with g(x-88*t,y+12*sin(6*t+j),j*17-52,.3+j*.04):
    pol([(-16,-7),(0,-2),(14,-10),(3,0),(1,4),(-4,0)])
  for h in range(3):
   with g(-640+70*t*(h+1),-350-1000*max(0,t-.28)**1.65*(.48+h*.33)):
    for i in range(-3,13):
     w=[95,150,235][h]
     if h==2 and 1<i<5:continue
     if w*i>1620:break
     tower(i*w,235+rng.uniform(-65,85)-h*9-(h==2)*rng.uniform(60,245),w,1000,1,rng,h==0)
  for j in range(4):
   with g(0,-415-1470*max(0,t-.21)**1.6+j*12):
    path('M-960-215 Q-200 350 921-214',None,K,1+j%2*2)
 if t<.65:
  with g(788+750*max(0,t-.19)**1.7,572+810*max(0,t-.18)**1.6):
   pol([(0,0),(317,-37),(1080,71),(980,290),(0,247)],K)
   pol([(0,0),(317,-37),(770,44),(290,77)],W,K,4)
   pol([(58,9),(143,-8),(362,6),(176,15)])
   for i in range(8):line([(i*51,i*14+5),(i*51,i*14+190)],D,3)
   line([(0,15),(286,90),(700,75)],G,3)
def shaft():
 # receding grid through view axis
 u=s(.68,1.11)
 if u==1:rect(0,0,1280,720,'deddd6');rect(0,0,1280,720,fine)
 with g(640,418,-23+18*sin(2*t)+18*s(1.8,2.7)):
  rng=random.Random(18)
  for j in range(16):
   a=j*22.5+4
   with g(0,0,a):
    d=(1-u)*955+40+rng.random()*115+75*s(1.9,2.4)
    w=rng.uniform(.092,.19)
    col=[L,G,'646466',W][j%4]
    pol([(-w*d,d),(w*d,d),(w*930,930),(-w*930,930)],col,K,1.65)
    pol([(-w*d,d),(-w*d-9,d+14),(-w*940-32,940),(-w*940,940)],K)
    for i in range(25):
     y=d*1.168**(i+(t*3.7)%1)
     if y>920:break
     if i==0:continue
     b=y*1.126
     pol([(-y*w*.92,y),(y*w*.92,y),(b*w*.92,b),(-b*w*.92,b)],K)
     for a1 in (-.53,0,.53):
      line([(y*w*a1,y),(b*w*a1,b)],col,y*.009)
    line([(-w*d,d),(w*d,d)],W,2.5)
def speeds(rng,n,cols,d0,d1,travel,th=1,length=.27):
 for j in range(n):
  a=rng.random()*tau;r=mix(d0,d1,(rng.random()+travel*(.7+rng.random()*.6))%1)
  w=th*(.25+rng.random()*1.3)
  v=length*rng.uniform(.55,1.6)
  pol([pt(r,a),pt(r*(1+v),a-w/r),pt(r*(1+v*2),a)],rng.choice(cols))
def inkworld():
 if t<1.11:sky()
 if t>.68:shaft()
 if .44<t<2.6:
  with g(640,414):speeds(random.Random(17),135,[K,W,W],max(145,640-790*(t-.45)),780,t*1.1,1.25,.75)
def local(x,y):
 u,v,z,r=track();a=radians(r)
 return u+z*(x*cos(a)-y*sin(a)),v+z*(x*sin(a)+y*cos(a))
def drop():
 if t<1.33 or t>=2.26:return
 x,y=local(16,-9)
 if t>1.77:
  b=s(1.77,2.07);x=mix(x,613,b);y=mix(y,199,b)
 q=s(1.63,2.24)
 X=mix(x,640,q);Y0=mix(y,k(1.62,351,1.84,373,2.08,320,2.24,423),q)
 a=k(1.33,0,1.62,13,1.82,20,2.1,34,2.24,23)
 if a<.01:return
 if t>1.62:
  u=s(1.62,2.12)
  x=mix(x,X-12,s(1.73,1.97));y=mix(y,Y0-125,s(1.74,1.97))
  c.move_to(x,y);c.curve_to(x+8,y+6,X-24*u,Y0-70*u,X-a*.65,Y0);c.line_to(X+a*.65,Y0);c.curve_to(X+14*u,Y0-70*u,x+3,y+7,x,y);paint(R)
  if t>1.95:
   for i in range(5):
    v=(t*3+i*.2)%1;ell(X+39*sin(i*134),Y0-70-205*v,4,9,R)
 with g(X,Y0,0,a/25,a/25*(1+.62*s(1.9,2.2))):
  path('M0-46 C-3-23 -27-17 -25 2 C-22 35 25 36 25 1 Q25-12 0-46',R,K,1.5)
  path('M-18 6 Q-20-11 -7-17 Q-15-8 -14 3Z',W);ell(-12,10,2,2,W)
def splash(rad,cl,seed,shape=1):
 if rad<.1:return
 rng=random.Random(seed)
 pp=[]
 for i in range(200):
  a=i*tau/200;v=rng.uniform(.9,1.1)
  if i%6==0:v+=rng.random()**2*.8*shape
  pp.append(pt(rad*v,a))
  if i%4==0:
   u,y=pt(rad*(1.17+rng.random()*.61),a);r=rad*(.006+rng.random()**3*.041)
   ell(u,y,r,r,cl)
 pol(pp,cl)
def iris():
 with g(640,423,(t-2.23)*48,1,.77+.23*s(2.22,2.78)):
  rad=1050*sat((t-2.22)/.47)**1.48
  splash(rad,R,41)
  splash(rad*.81,K,34)
  for i,cl in enumerate([W,P,V,E,N]):
   a=rad*(.74-.09*i)
   if a>1:splash(a,cl,32+i,.28)
  if t<2.39:return
  rng=random.Random(1);u=s(2.37,2.78)
  for j in range(26):
   with g(0,0,j*360/26+(-1)**j*(1-u)*64):
    d=(.18+rng.random()*.28)*rad*(1-.66*u);b=rad*rng.uniform(.74,1.04)
    pol([(d,-d*.08),(b,-b*.13),(b,b*.15),(d,d*.16)],rng.choice([P,W,G,I,V,T,I,W,E]),K,2)
    if j%2:pol([(d,d*.17),(b,b*.05),(b,b*.15)],N)
def tunnel():
 rng=random.Random(141)
 dx=k(2.5,640,3.1,603,3.6,727,4.3,565,4.9,686,5.32,667,5.7,690,6.05,640)
 dy=k(2.5,423,3.33,366,4,245,4.5,334,5.3,326,5.7,233,6,340)
 with g(dx,dy,(t-3)*65):
  fade=s(3.55,4.53)
  for j in range(42):
   a=j*tau/42;h=rng.uniform(.01,.108)
   r=rng.uniform(30,220)+fade*890
   pol([pt(r,a),pt(1200,a-h),pt(1170,a+.022)],rng.choice([B,B,'0b2259','0a1d4b']))
  speeds(rng,148,[B,V,'143172',B],72,860,t*.44,.94,.47)
  if t<4.52:
   for j in range(34):
    a=j*tau/34;w=rng.uniform(.015,.138);b=66*exp(((t*.96+rng.random())%1)*2.65)+fade*1000
    m=b*rng.uniform(1.42,3.26);cl=rng.choice([R,V,P,I,E,T])
    pol([pt(b,a),pt(m,a-w),pt(m,a+w),pt(b,a+.046)],cl)
    pol([pt(b,a+.046),pt(m,a+w),pt(m,a+w+.048),pt(b*1.06,a+.08)],B)
    if j%4==0:pol([pt(b,a),pt(m,a-w),pt(m,a)],half)
   for j in range(5):
    with g(0,0,j*72+32*sin(t*4+j)):
     scale=1+fade*13
     c.scale(scale,scale)
     path('M60 5 C120-28 157-276 340-177 C615 2 260 421 900 360 L1010 183 C372 396 663-94 377-201 C143-293 156-37 60 5',[T,V,P,R,'b51643'][j])
     path('M339-177 Q417-123 432-58 Q437-127 373-177Z',B)
  if t>5.15:
   a=s(5.15,5.75)
   for j in range(21):
    m=j*tau/21;w=a*rng.uniform(.008,.092)
    pol([pt(17,m),pt(1100,m-w),pt(1100,m+w)],Y)
   ell(0,0,35*a,35*a,E)
def orbs(front):
 rng=random.Random(9)
 for j in range(14):
  v=(rng.random()+.79*(t-3))%1
  if (v>.784)!=front:continue
  a=t*1.2+tau*j/14;d=(100+v**2.4*810)+880*s(3.92,4.48)
  u,w=pt(d,a);r=(14+v**3*180)*rng.uniform(.46,1.32)
  with g(640+u,360+w,degrees(a),r/90):
   cl,sh=[(P,'c51658'),(V,'3823bc'),(T,'ba1830')][j%3]
   path('M-76 0 C-103-100 49-136 86-44 C143 70 -39 156 -76 0',cl,B,1.8)
   path('M-75 0 C-36 62 62 41 92-26 C135 58 -39 156 -75 0',sh)
   path('M-65-19 Q-66-57 -24-74 Q-55-53 -65-19 M-38 47 Q4 73 54 30 Q3 86 -38 47',B)
def stairs(fg):
 u=s(3.89,4.52)*(1-s(5.38,5.98))
 if u<.008:return
 # rotate the two helixes, separate treads by depth
 v=(t-4.42)*11.5
 with g(640,357,15*cos(t*4.1)+18):
  if not fg:
   for i in range(-18,19):
    with g(51*i,-870+(v%4)*60):
     path('M0 0 C40 100 -20 240 0 360 C40 460 -20 600 0 720 C40 820 -20 960 0 1080 C40 1180 -20 1320 0 1440 C40 1540 -20 1680 0 1800',None,'112457',1.4*u)
  parts=[]
  for i in range(-32,40):
   h=i-v
   if abs(h)>15:continue
   for b in [0,1]:
    a=i*.49+b*pi+(t-4.2)*.94
    z=sin(a);fac=1/(1-.34*z)
    x=cos(a)*(266+810*(1-u));y=h*(73+55*(1-u))
    y+=18*z
    if (z>.78 and i==2 and b==0)!=fg:continue
    parts.append((z,x*fac,y*fac,fac,i,b))
  for z,x,y,fac,i,b in sorted(parts):
   with g(x,y,0,fac):
    w=107;h=32;q=-y*.099-.1*x
    col=[P,I,V,I][(i+b)%4]
    pol([(-w,-h),(w*.43,-h+9),(w,4),(w,45),(w*.44,40),(-w,-7)],B,N,2)
    pol([(-w,-h),(w*.43,-h+9),(w,4),(-w*.54,0)],col,K,1.2)
    pol([(-w*.54,0),(w,4),(w,44),(-w*.54,43)],B)
    pol([(-w,-h),(-w*.54,0),(-w*.54,43),(-w,2)],[I,P,V][i%3])
    line([(-w,-h),(-w*.54,0),(w,4)],W,1.4)
def exitportal():
 a=s(5.75,6.19);b=s(6.12,6.73)
 if t<5.75 or t>6.73:return
 with g(640+40*b,319-278*b,(t-5.8)*115,1,.98-.48*b):
  rad=1150*a*(1-b)**1.8
  if rad<1:return
  splash(rad,Y,44);splash(rad*.8,W,6)
  for j in range(20):
   with g(0,0,j*18):
    pol([(0,0),(rad,-rad*.08),(rad*.75,rad*.05)],[V,I,E,N][j%4])
  splash(rad*.56,E,5,.55);splash(rad*.38,V,35,.23);splash(rad*.28,N,13,.18)
  for i in range(32):
   with g(0,0,i*11.25):
    pol([(rad*.16,0),(rad*.39,rad*.02),(rad*.33,0)],[Y,P,W,E][i%4])
  ell(0,0,rad*.14,rad*.14,R)
def chute():
 if not 6.05<t<7.6:return
 x,y,z,r=track();u=s(6.06,6.53);f=s(7.07,7.58);q=s(6.06,6.26)
 px=x+mix(105,0,u)+f*720;py=y-z*55-q*(240+u*74)+f*218
 span=q*(50+288*u)*(1-f*.49)
 if span<1:return
 def coord(a):return (px+a*span,py+(100*u+30)*a*a+sin(a*3+t*14)*(5+27*f)+a*70*f)
 for i in range(13):
  a=i/6-1
  if i==6 or f>.66:continue
  b=coord(a);ha=poses().reshape(8,2)[1 if i<6 else 3]
  end=local(*(ha if t>6.29 else ((-30 if i<6 else 30),-48)))
  line([b,end],K,3.5);line([b,end],W,1.45)
 for i in range(12):
  a=i/6-1;b=(i+1)/6-1
  x0,y0=coord(a);x1,y1=coord(b);w=x1-x0;h=(24+70*u)*(1-f*.64)*(1-.48*a*a)
  c.move_to(x0,y0);c.curve_to(x0+w*.22,y0-h*.27,x1-w*.22,y1-h*.27,x1,y1)
  c.line_to(x1+3,y1+h);c.curve_to(x1-w*.28,y1+h*.84,x0+w*.24,y0+h*.84,x0-3,y0+h);c.close_path()
  paint([W,K,K,W][i%4],K,2.5)
  pol([(x0,y0+3),(x0+w*.31,y0+h*.72),(x0+5,y0+h*.94)],G if i%4 in [0,3] else D)
  line([(x0,y0+1),(x0-2,y0+h)],G,1.7)
  pol([(x0,y0+h),(x1,y1+h),(x1-8,y1+h*.86),(x0+9,y0+h*.86)],D,K,1)
def impact():
 u=s(7.06,7.64)
 if u<=0 or u>=1:return
 with g(843,634,0,1,.32):
  for i in range(22):
   with g(0,0,182+i*8.27):
    x=40+175*u
    pol([(x,0),(x+(1-u)*(75+80*(i%4)),0),(x+14,10*(1-u))],W if i%2 else K)
def hero_outline():
 c.push_group();hero();pat=c.pop_group()
 for i in range(8):
  with g(*pt(2.35,i*tau/8)):
   color(W);c.mask(pat)
 c.set_source(pat);c.paint()
def world():
 if t<2.97:
  inkworld()
  if t>2.22:iris()
 if 2.63<t<6.14:
  c.save()
  if t<2.97:
   c.arc(640,423,900*s(2.63,2.97)**2,0,tau);c.clip()
  rect(0,0,1280,720,N);tunnel()
  if t<4.48:orbs(False)
  stairs(False)
  c.restore()
 exitportal();chute();impact();scraps();easter();hero_outline();drop()
 if 2.97<t<4.48:orbs(True)
 stairs(True)
timing=PchipInterpolator([0,22,48,69,85,108,132,167,168,200,224,247,292,318,342,357,376,407],[.54,.97,1.55,1.99,2.34,2.92,3.37,3.61,3.61,3.74,4.03,4.53,5.68,6.32,6.96,7.38,7.89,7.99])
def span(a,b):return sm((F-a)/(b-a))
def offer():return span(371,391)
def base_track():
 orig=oldtrack()
 if 0<=F<45:
  start=np.array([805-5.6*F,320+F*1.6,1.47-.012*F,-35-.73*F])
  orig=mix(start,orig,span(0,31))
 if F>355:
  orig[1]+=11*span(360,368)*(1-span(368,377))
 return orig
def sky():
 rect(0,0,1280,720,'c4c3c1');rect(0,0,1280,720,fine)
 with g(660,370,-13+8*span(0,28)):
  ell(96,-83,292,292,W)
  rng=random.Random(11)
  for i in range(19):
   x=rng.uniform(-1100,350);y=rng.uniform(-400,320)-F*4
   pol([(x,y),(x+320,y-9),(x+600,y),(x+300,y+3)],L)
  for i in range(11):
   x,y=rng.uniform(-270,140),rng.uniform(-300,-110)
   with g(x-4*F,y-3*F,18*sin(i*5),.5+rng.random()*.62):
    pol([(-16,-7),(0,-2),(14,-10),(3,0),(1,4),(-4,0)])
  for j in range(16):
   x=-810+j*105;h=rng.uniform(200,520)-F*10
   rect(x,h,113,1130,'8a8a88');rect(x+4,h+19,78,980,half)
   line([(x+12,h),(x+12,h-79)],D,2)
  for j in [-1,1]:
   with g(0,0,0,j,1):
    for z in range(3):
     with g(245+146*z,-48-134*z-F*(14+z*5),-13):
      w=150+z*55
      pol([(0,0),(w,-32),(w,1900),(0,1900)],D,K,4)
      rect(w,-31,140,1900,K)
      line([(20,-4),(20,-131)],K,3);line([(31,-6),(31,-68)],K,6)
      for i in range(42):
       y=i*44+15
       pol([(1,y),(w,y-32),(w,y-1),(1,y+31)],K)
       if i%4==0:line([(w+3,y-23),(w+130,y-23)],G,8)
       if i%3==0:pol([(58,y-6),(92,y-12),(92,y+8),(58,y+15)],W)
      for i in range(6):line([(i*w/6,1-i*5),(i*w/6,1900)],G,3)
      line([(0,0),(w,-32)],W,3)
      line([(0,1),(0,1900)],L,4)
  for i in range(18):
   x=rng.uniform(-600,620);y=rng.uniform(-350,590)-F*16
   pol([(x,y),(x+3,y+170),(x-1,y+410)],W)
def label(x,y,h,txt,cl=K):
 c.select_font_face('DejaVu Sans',ca.FONT_SLANT_NORMAL,ca.FONT_WEIGHT_BOLD);c.set_font_size(h);color(cl);c.move_to(x,y);c.show_text(txt)
def paper(x,y,angle,z,fold,design):
 with g(x,y,angle,z,z*fold):
  path('M-24-17 Q-3-23 23-16 L26 16 Q6 12 -22 19Z',W,K,1.6)
  if design%3==0:
   rect(-18,-12,13,11,R);rect(0,-11,17,2)
  else:rect(-17,-12,23,3)
  for i in range(3):line([(-16,2+i*4),(16-i*3,i*4)],D,1.2)
  pol([(16,9),(26,16),(17,15)],G)
def wrist():
 p=poses()[2:4];return local(*p)
def scraps():
 if F<=0 or F>246 or 155<=F<=176:return
 for j in range(19):
  v=(F+6*j+1)%105/105;seed=random.Random(j)
  x=mix(534,seed.uniform(-330,1660),.39+v*.68)+96*sin(v*6+j)
  y=855-v*1050+40*cos(j*2+v*9)
  z=seed.uniform(.22,1.22)*(.71+.3*sin(6*v+j))*(1-span(208,246))*span(0,10)
  if z>.012:paper(x,y,420*v+j*34,z,.11+.89*abs(cos(j+v*9)),j)
def folder():
 if F>212:return
 r=track()[3]
 a=span(127,147);b=span(183,212)
 q=span(139,155)*(1-span(176,196))
 scale=track()[2]
 x,y=local(-41,20)
 angle=mix(r-87,-6,a)+b*108
 z=mix(.484*scale,2.35,a)+span(151,161)*4.9*(1-span(173,192))-b*2.31
 X=mix(x,640,a)-b*899-188*sin(a*pi);Y=mix(y,364,a)-b*544+91*sin(a*pi)
 if F>142:angle=mix(angle,0,span(142,159)*(1-span(173,192)))
 if J>=232:
  with g(X,Y,angle,z,z*mix(.713,1,span(127,140))):
   cover(q)
 if 0<F<=136:
  for i in range(5):
   u=((F+i*6)%31)/31
   x1,y1=local(-47,-31)
   paper(mix(x1,X,a)-(30+sin(F*.12+i*17)*45+u*94)*z,mix(y1,Y,a)-z*(17+u*184),angle+u*175+i*12,z*(.29+u*.46)*span(0,8)*(1-span(128,137)),.22+.78*abs(cos(i+u*6)),i)
def cover(q):
  dep=1-span(127,141)
  if dep>0:
   pol([(-108,76),(108,76),(98,76+21*dep),(-117,76+21*dep)],"871c1c",K,3)
   pol([(108,-72),(108,76),(98,76+21*dep),(98,-60)],W,K,2)
  path('M-108 76 L-108-72 L-92-72 L-84-85 L-24-85 L-13-72 L108-72 L108 76Z',R,K,2.6)
  rect(-81,-80,45,4,I)
  for j in range(3):
   with g(0,-2,-4+j*2+sin((phase()*3 if J<72 else F*.23)+j)*2*(1-q)):rect(-97,-64,194,129,L,K,1.2)
  rect(-97,-64,194,129,W,K,1)
  # tabbed cover hinges open leftward
  w=cos(pi*q)
  if abs(w)>.006:
   with g(-106,0,0,w,1):
    path('M0-59 L70-59 L86-69 L215-69 L215 76 L0 76Z',R,K,2.4)
    if w>0:
     rect(12,-46,91,24,W,K,1.1);label(18,-30,11,'K. DEV    /   01')
     line([(14,56),(194,56)],K,1.7)
     u=span(127,140)
     with g(54*(1-u),0,0,.75+.25*u,1):
      rect(12,-9,191,47,None,W,2.4);label(20,22,24,'TOP SECRET',W)
     for j in range(6):rect(164+j*6,-47,1+j%3,24)
    else:rect(15,-36,181,93,'cc2822')
def easter():pass
def scene():
 if not clear:rect(0,0,1280,720,'242424')
 if 161<=F<=172:rect(0,0,1280,720,W);return
 if J<72:
  if J>41 and not looping and not clear:
   c.save()
   edge=(J-41)/30*1900-445
   polclip=[(0,0),(edge+390,0),(edge+180,216),(edge+280,168),(edge-9,720),(0,720)]
   c.move_to(*polclip[0])
   for p in polclip[1:]:c.line_to(*p)
   c.close_path();c.clip()
   sky();c.restore()
  trail()
  hero_outline()
 else:world()
 folder();joke()
 if J>=72:extras(round(F))
def easter():
 if 202<F<246:
  u=span(202,215)*(1-span(232,246));v=(F-202)/44
  with g(1045+25*sin(v*5),454-v*399,9-18*v,u*1.15):
   rect(-154,-50,333,140,K);rect(-165,-61,332,140,I,K,4)
   rect(-157,-54,316,31,V);label(-145,-32,19,'Gravity.exe',W)
   rect(130,-50,22,22,W,K,2);line([(135,-45),(147,-33)],K,2);line([(135,-33),(147,-45)],K,2)
   label(-147,12,20,'Task failed successfully.')
   rect(-37,30,74,33,K);rect(-41,26,74,33,Y,K,2);label(-18,50,19,'OK')
   with g(98-span(212,229)*85,91-46*span(212,229),-10,1.2):
    pol([(0,0),(1,38),(11,30),(18,46),(25,43),(19,26),(32,26)],W,K,2.4)
 if 249<F<290:
  v=(F-249)/41
  u=span(249,261)*(1-span(277,290))
  with g(193+54*sin(5*v),542-382*v,-14+26*v,1.23*u):
   # floating sunglassed rubber duck
   path('M-52 7 C-42-12 -22-1 -16-5 C-48-79 54-90 45-23 Q46-7 24 2 Q68 16 37 40 Q22 58 -24 52 Q-82 47 -83-9Z',Y,K,4)
   path('M28-15 Q47-20 66-14 Q61 5 30-5Z',R,K,3)
   path('M-62 16 Q-40 28 -20 15 Q17 16 -1 34 Q-33 55 -62 16Z','ff9824',K,2)
   with g(15,-53+span(253,264)*19):
    pol([(-52,-6),(38,-6),(38,2),(32,2),(32,10),(26,10),(26,15),(13,15),(13,10),(8,10),(8,3),(0,3),(0,10),(-6,10),(-6,15),(-22,15),(-22,10),(-28,10),(-28,2),(-52,2)])
    for x in [-23,-16,13,20]:line([(x,-1),(x+5,5)],W,2.4)
def joke():
 if F<345:return
 u=span(345,367);v=span(374,391);a=span(366,372)*(1-span(374,382))
 x,y=local(-2,-91)
 xx=mix(765+72*sin((F-345)*.32),x,u)
 yy=mix(-80,y,u)
 x2,y2=local(-141,-86)
 xx=mix(xx,x2-44,v);yy=mix(yy,y2+6,v)-65*sin(v*pi)
 with g(xx,yy,240*(1-u)+8*sin(F*.7)*(1-v)-6*v,(.76+.36*v)*(1+.19*a)):
  if F<380:
   paper(0,0,0,2.25,1,1)
  else:
   h=42-10*span(380,388)
   rect(-53,-h,106,2*h,W,K,3)
   pol([(-53,h),(0,-6),(53,h)],L,K,2)
   pol([(-53,-h),(0,mix(-65,8,span(380,387))),(53,-h)],W,K,2)
   if F>=386:
    path('M0 16 C-32-4 -8-13 0-4 C8-13 32-4 0 16',R)
 if 365<F<376:
  for i in range(5):
   with g(x,y,i*38+183):
    pol([(57,0),(95+12*(i%2),-3),(82,6)],Y if i%2 else W)

fmap=PchipInterpolator([0,72,166,180,205,231,269,300,311],[-72,0,94,108,117,127,147,161,167])
intro=PchipInterpolator([0,36,51,60,72],[0,.015,.19,.34,.54])
pre=PchipInterpolator([0,36,51,60,72],[[941,280,1.37,0],[938,282,1.37,-1],[892,342,1.36,-20],[864,263,1.38,-27],[805,320,1.47,-35]])
def track():
 if J<72:
  p=phase()
  fly=np.array([886+13*sin(p),365+11*sin(p*2),.526+.012*sin(p),-68+6*sin(p)+2*sin(3*p)])
  return mix(fly,np.array([805,320,1.47,-35]),ramp())
 x,y,z,r=base_track()
 amp=span(104,119)*(1-span(136,149))
 return x+amp*88,y-amp*24,z+amp*.81,r+amp*37
def poses():
 u=baseposes().copy()
 if J<72:
  p=phase()
  u[4:]+=np.array([7*sin(2*p),8*cos(2*p),10*sin(2*p),14*cos(2*p),12*cos(p),9*cos(p),34*sin(2*p),12*cos(2*p),-8*sin(2*p),6*sin(p),-14*sin(2*p),22*sin(p)])*(1-ramp())
 h=span(85,101)*(1-span(123,128))
 u[:4]=mix(np.array([-82,-2,-43,-29]),u[:4],span(-31,0))
 u[:4]=mix(u[:4],np.array([-85,7,-34,-17]),h)
 return u

def extras(i):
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
clear=False

looping=False
def ramp():return 0 if looping else sm(J/72)
def phase():return tau*(J%72)/72
def trail():
 p=phase()
 a=1 if looping else 1-sm((J-29)/42)
 if a<.01:return
 rng=random.Random(546)
 for i in range(35):
  n=rng.choice([2,3,4])
  v=(rng.random()+n*p/tau)%1
  x=rng.uniform(660,1170)+45*v
  y=886-1080*v
  h=rng.uniform(23,119)
  w=rng.uniform(.38,1.6)*a
  pol([(x,y),(x+w,y+h*.2),(x-4,y+h)],['636363','898783','525253','444449'][i%4])
 for i in range(6):
  v=(p/tau+(i+.25)/6)%1
  x=855+(-1)**i*(79+100*v)+23*sin(11*v+i)
  y=834-960*v
  paper(x,y,550*v+37*i,(.33+.09*(i%4))*a,.16+.84*abs(cos(v*14+i)),i)
