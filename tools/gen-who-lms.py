# Builds web/src/app/core/who-lms.ts (and the mobile copy) from the WHO anthro tables.
# Usage: python3 tools/gen-who-lms.py <folder with weianthro.txt, lenanthro.txt, hcanthro.txt> > web/src/app/core/who-lms.ts
import sys,csv
def load(p):
    d={}
    with open(p) as f:
        r=csv.reader(f,delimiter='\t'); next(r)
        for row in r:
            d[(int(row[0]),int(row[1]))]=(float(row[2]),float(row[3]),float(row[4]))
    return d
w=load(sys.argv[1]+'/weianthro.txt'); l=load(sys.argv[1]+'/lenanthro.txt'); h=load(sys.argv[1]+'/hcanthro.txt')
day=lambda m: round(m*30.4375)
def at(d,sex,m):
    x=m*30.4375; a=int(x); f=x-a
    if (sex,a+1) not in d or f==0: return d[(sex,a)]
    lo,hi=d[(sex,a)],d[(sex,a+1)]
    if d is l and a==730: lo,hi=d[(sex,731)],d[(sex,732)]; f=f-1  # height side at 24 months
    return tuple(lo[i]+f*(hi[i]-lo[i]) for i in range(3))
def ext24(sex):
    a,b=l[(sex,729)],l[(sex,730)]; return tuple(b[i]+0.5*(b[i]-a[i]) for i in range(3))
fmt=lambda t: '[%s]'%','.join('%.5g'%v for v in t)
def arr(d,sex,ms): return '['+','.join(fmt(at(d,sex,m)) for m in ms)+']'
M=range(61)
out=['// Generated from the WHO Child Growth Standards (2006), anthro package tables weianthro, lenanthro, hcanthro.',
'// Source: https://github.com/WorldHealthOrganization/anthro (data-raw/growthstandards). Do not edit by hand.',
'// One [L, M, S] row per completed month (interpolated at month x 30.4375 days, like the WHO monthly tables), 0 to 60. sex: L = boy (WHO 1), P = girl (WHO 2).',
'export type Lms = readonly [number, number, number];',
'export const WHO_LMS: Record<"weight" | "length" | "head", Record<"L" | "P", readonly Lms[]>> = {']
for name,d in (('weight',w),('length',l),('head',h)):
    out.append('  %s: {'%name)
    for k,s in (('L',1),('P',2)):
        out.append('    %s: %s,'%(k,arr(d,s,M)))
    out.append('  },')
out.append('};')
out.append('/** Recumbent length at 24 months (the table switches to standing height at 24). */')
out.append('export const WHO_LENGTH_24: Record<"L" | "P", Lms> = { L: %s, P: %s };'%(fmt(ext24(1)),fmt(ext24(2))))
print('\n'.join(out))
