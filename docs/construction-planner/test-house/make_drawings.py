from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A3, landscape
from reportlab.lib.colors import black, grey, HexColor
import csv, json
W,H=landscape(A3); X=[0,3500,7500]; Y=[0,4000,8500]; GX='123'; GY='ABC'; WALL=230
F={'F1':(4,1200,1200,350,50,10,150),'F2':(4,1500,1500,400,50,12,150),'F3':(1,1800,1800,450,50,12,125)}
C={'C1':(4,230,300,3000,40,12,6,8,150),'C2':(4,230,380,3000,40,16,6,8,150),'C3':(1,300,380,3000,40,16,8,8,150)}
B={'B1':(3,230,380,3270,25,12,2,16,2,8,150),'B2':(3,230,380,3770,25,12,2,16,3,8,150),'B3':(3,230,450,3770,25,12,2,16,3,8,150),'B4':(3,230,450,4270,25,16,2,16,3,8,125)}
S={'S1':(1,3500,4000,125,20,10,150,8,200),'S2':(1,4000,4000,125,20,10,150,8,200),'S3':(1,3500,4500,125,20,10,150,8,200),'S4':(1,4000,4500,125,20,10,125,8,200)}
corner=lambda i,j:(i!=1 and j!=1); kind=lambda i,j:'3' if i==1 and j==1 else ('1' if corner(i,j) else '2')
SC=0.066
def sheet(c,no,title,rev='R0'):
    c.setLineWidth(1.5); c.rect(20,20,W-40,H-40); c.setLineWidth(.8); c.rect(W-330,20,310,95)
    c.setFont('Helvetica-Bold',13); c.drawString(W-320,96,'TEST HOUSE G+1  (7.5 m x 8.5 m c/c)')
    c.setFont('Helvetica',11); c.drawString(W-320,78,title); c.drawString(W-320,60,'All dimensions in mm. Do not scale.')
    c.setFont('Helvetica-Bold',22); c.drawString(W-320,30,no); c.setFont('Helvetica',11); c.drawString(W-230,32,'Rev '+rev+'   22 Dec 2026')
    c.setFillColor(HexColor('#B00020')); c.setFont('Helvetica-Bold',12); c.drawString(34,H-38,'SOFTWARE TEST DRAWING - NOT DESIGNED BY AN ENGINEER - NOT FOR CONSTRUCTION'); c.setFillColor(black)
def grid(c,ox,oy):
    c.setFont('Helvetica-Bold',12)
    for i,x in enumerate(X):
        px=ox+x*SC; c.setDash(6,4); c.setLineWidth(.5); c.line(px,oy-25,px,oy+Y[2]*SC+45); c.setDash(); c.circle(px,oy+Y[2]*SC+57,12); c.drawCentredString(px,oy+Y[2]*SC+53,GX[i])
    for j,y in enumerate(Y):
        py=oy+y*SC; c.setDash(6,4); c.line(ox-45,py,ox+X[2]*SC+25,py); c.setDash(); c.circle(ox-57,py,12); c.drawCentredString(ox-57,py-4,GY[j])
    c.setFont('Helvetica',11)
    for i in range(2):
        a,b=ox+X[i]*SC,ox+X[i+1]*SC; c.line(a,oy-40,b,oy-40); c.drawCentredString((a+b)/2,oy-36,str(X[i+1]-X[i]))
        for t in(a,b): c.line(t-3,oy-43,t+3,oy-37)
        a,b=oy+Y[i]*SC,oy+Y[i+1]*SC; px=ox-80; c.line(px,a,px,b); c.saveState(); c.translate(px-4,(a+b)/2); c.rotate(90); c.drawCentredString(0,0,str(Y[i+1]-Y[i])); c.restoreState()
        for t in(a,b): c.line(px-3,t-3,px+3,t+3)
def table(c,x,top,title,head,rows,w):
    c.setFont('Helvetica-Bold',13); c.drawString(x,top+8,title); h=21; tot=sum(w)
    for r,row in enumerate([head]+rows):
        y=top-h*(r+1); c.setLineWidth(.6); xx=x
        c.setFont('Helvetica-Bold' if r==0 else 'Helvetica',9.5 if r==0 else 11)
        for k,v in enumerate(row): c.rect(xx,y,w[k],h); c.drawCentredString(xx+w[k]/2,y+6,str(v)); xx+=w[k]
def cols(c,ox,oy,label=True):
    for i,x in enumerate(X):
        for j,y in enumerate(Y):
            k=C['C'+kind(i,j)]; a,b=k[1]*SC,k[2]*SC; px,py=ox+x*SC,oy+y*SC
            c.setFillColor(grey); c.rect(px-a/2,py-b/2,a,b,fill=1); c.setFillColor(black)
            if label: c.setFont('Helvetica-Bold',11); c.drawString(px+14,py+15,'C'+kind(i,j))
def arch(c):
    sheet(c,'A-01','GROUND FLOOR PLAN (first floor similar)'); ox,oy=190,150; grid(c,ox,oy); t=WALL*SC
    for x in X: c.setLineWidth(1.2); c.rect(ox+x*SC-t/2,oy-t/2,t,Y[2]*SC+t)
    for y in Y: c.rect(ox-t/2,oy+y*SC-t/2,X[2]*SC+t,t)
    cols(c,ox,oy,False)
    for n,x,y,d in [('LIVING',5500,2000,'3770 x 3770'),('KITCHEN',1750,2000,'3270 x 3770'),('BEDROOM',5500,6250,'3770 x 4270'),('STAIR + TOILET',1750,6250,'3270 x 4270')]:
        c.setFont('Helvetica-Bold',13); c.drawCentredString(ox+x*SC,oy+y*SC,n); c.setFont('Helvetica',10); c.drawCentredString(ox+x*SC,oy+y*SC-14,d)
    table(c,760,640,'DOORS AND WINDOWS (per floor)',['Mark','Nos','Size W x H'],[['D1',1,'1000 x 2100'],['D2',3,'900 x 2100'],['W1',4,'1200 x 1200'],['V1',1,'600 x 450']],[60,50,130])
def found(c):
    sheet(c,'S-01','FOOTING AND COLUMN LAYOUT','R1'); ox,oy=190,150; grid(c,ox,oy)
    for i,x in enumerate(X):
        for j,y in enumerate(Y):
            f=F['F'+kind(i,j)]; s=f[1]*SC; c.setDash(3,2); c.rect(ox+x*SC-s/2,oy+y*SC-s/2,s,s); c.setDash(); c.setFont('Helvetica',10); c.drawString(ox+x*SC+14,oy+y*SC-24,'F'+kind(i,j))
    cols(c,ox,oy)
    table(c,745,690,'FOOTING SCHEDULE',['Mark','Nos','L','W','D','Bars both ways'],[[k,v[0],v[1],v[2],v[3],f'{v[5]} dia @ {v[6]}'] for k,v in F.items()],[45,40,50,50,45,120])
    table(c,745,540,'COLUMN SCHEDULE (per floor, 2 floors)',['Mark','Nos/floor','b x D','Height','Main bars','Ties'],[[k,v[0],f'{v[1]} x {v[2]}',v[3],f'{v[6]} - {v[5]} dia',f'{v[7]} @ {v[8]}'] for k,v in C.items()],[45,60,75,55,80,75])
def frame(c,no,title):
    sheet(c,no,title); ox,oy=190,150; grid(c,ox,oy); t=230*SC
    c.setLineWidth(1)
    for x in X: c.rect(ox+x*SC-t/2,oy,t,Y[2]*SC)
    for y in Y: c.rect(ox,oy+y*SC-t/2,X[2]*SC,t)
    cols(c,ox,oy,False); c.setFont('Helvetica-Bold',11)
    for y in Y: c.drawCentredString(ox+1750*SC,oy+y*SC+11,'B1'); c.drawCentredString(ox+5500*SC,oy+y*SC+11,'B2')
    for x in X: c.drawString(ox+x*SC+10,oy+2000*SC,'B3'); c.drawString(ox+x*SC+10,oy+6250*SC,'B4')
    for n,x,y in [('S1',1750,2000),('S2',5500,2000),('S3',1750,6250),('S4',5500,6250)]:
        c.circle(ox+x*SC,oy+y*SC+4,15); c.drawCentredString(ox+x*SC,oy+y*SC,n); c.setFont('Helvetica',10); c.drawCentredString(ox+x*SC,oy+y*SC-24,'T = 125'); c.setFont('Helvetica-Bold',11)
    table(c,725,690,'BEAM SCHEDULE (this floor)',['Mark','Nos','b x D','Clear L','Top','Bottom','Stirrups'],[[k,v[0],f'{v[1]} x {v[2]}',v[3],f'{v[6]}-{v[5]}',f'{v[8]}-{v[7]}',f'{v[9]} @ {v[10]}'] for k,v in B.items()],[45,35,75,55,50,55,75])
    table(c,725,520,'SLAB SCHEDULE (this floor)',['Mark','Nos','L x W (c/c)','T','Main (short)','Dist.'],[[k,v[0],f'{v[1]} x {v[2]}',v[3],f'{v[5]} @ {v[6]}',f'{v[7]} @ {v[8]}'] for k,v in S.items()],[45,35,95,40,85,75])
def sect(c):
    sheet(c,'S-04','SECTION AND GENERAL NOTES'); ox,oy=140,170; s=.075
    c.setLineWidth(1)
    for x in (0,3500,7500): c.rect(ox+x*s-9,oy,18,6700*s)
    for z in (3000,6250): c.rect(ox-9,oy+z*s,7500*s+18,125*s); c.setFont('Helvetica',11); c.drawString(ox+1200*s,oy+z*s+14,'SLAB 120 THK')
    for x in (0,3500,7500): c.rect(ox+x*s-45,oy-26,90,26)
    for a,b,t in [(0,3000,'3000'),(3250,6250,'3000')]: c.line(ox+7500*s+40,oy+a*s,ox+7500*s+40,oy+b*s); c.drawString(ox+7500*s+46,oy+(a+b)/2*s,t)
    n=['1. Concrete: M20 footings, columns, beams and slabs.','2. Steel: Fe 500.','3. Clear cover: footing 50, column 40, beam 25, slab 20.','4. Tie and stirrup hooks 135 degrees.','5. Cutting length for this test: Method A, k = 3.','6. Column height is per floor, plinth to beam soffit level.','7. Beam length is clear between columns.','8. Laps, dowels, stairs, plinth beams and lintels are not shown.','9. If two sheets disagree, ask the engineer.']
    c.setFont('Helvetica-Bold',13); c.drawString(800,690,'GENERAL NOTES'); c.setFont('Helvetica',11.5)
    for i,t in enumerate(n): c.drawString(800,665-22*i,t)
pages=[('A-01',arch),('S-01',found),('S-02',lambda c:frame(c,'S-02','FIRST FLOOR FRAMING (beams and slabs)')),('S-03',lambda c:frame(c,'S-03','ROOF FRAMING (beams and slabs)')),('S-04',sect)]
import os; os.makedirs('out',exist_ok=True)
for n,f in pages: c=canvas.Canvas(f'out/{n}.pdf',pagesize=(W,H),invariant=1); c.setTitle(n); f(c); c.save()
# independent answer key: concrete volume and piece counts, both floors
rows=[]
for k,v in F.items(): rows.append(('footing',k,v[0],v[1]*v[2]*v[3]/1e9))
for k,v in C.items(): rows.append(('column',k,v[0]*2,v[1]*v[2]*v[3]/1e9))
for k,v in B.items(): rows.append(('beam',k,v[0]*2,v[1]*v[2]*v[3]/1e9))
for k,v in S.items(): rows.append(('slab',k,v[0]*2,v[1]*v[2]*v[3]/1e9))
with open('out/key.csv','w') as f:
    w=csv.writer(f); w.writerow(['type','mark','count_both_floors','concrete_each_m3','concrete_total_m3'])
    for t,k,n,v in rows: w.writerow([t,k,n,f'{v:.6f}',f'{n*v:.4f}'])
    w.writerow(['TOTAL','',sum(r[2] for r in rows),'',f'{sum(r[2]*r[3] for r in rows):.4f}'])
