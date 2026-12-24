import glob,re,json
def schritte(p,kopf):
    out=[]
    for f in glob.glob(p,recursive=True):
        t=open(f,encoding='utf8',errors='ignore').read();m=re.split(kopf,t,flags=re.I|re.M)
        if len(m)<2: continue
        for z in m[-1].split('\n'):
            z=re.sub(r'^\s*(\d+[.)]|[-*])\s*','',z);z=re.sub(r'!?\[([^\]]*)\]\([^)]*\)|[*_`]|<[^>]+>',r'\1',z).strip()
            if z.startswith('#'): break
            out+= [s.strip() for s in re.split(r'(?<=[.!?])\s+(?=[A-ZÄÖÜ])',z) if 12<len(s.strip())<220]
    return list(dict.fromkeys(out))
en=schritte('/home/claude/korpus/LukeSmithxyz_based.cooking/content/**/*.md',r'^## *(?:Directions|Method|Instructions|Preparation).*$')
de=schritte('/home/claude/korpus/skoenig_kochbuch/content/**/*.md',r'^## *(?:Zubereitung|Anleitung).*$')
json.dump(en,open('/tmp/wn/en.json','w'));json.dump(de,open('/tmp/wn/dekorpus.json','w'),ensure_ascii=False);print(len(en),len(de));print(en[100:106],de[100:104])
