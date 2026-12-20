"""In-memory Daily engine. The caller provides the trusted owner and model transport."""
import re, json, time, uuid, threading, hashlib
from pathlib import Path
from model import clock
sample = Path(__file__).resolve().parents[1] / "public/talk/daily/cards.json"
cards = {c["id"]: c for c in json.loads(sample.read_text(encoding="utf8"))}
model_name='Qwen2.5-7B-Instruct'
from fast_generation import generate,suggest
from daily_feedback import Feedback,required
def intent(text):
    x=re.sub(r"[^\w ]","",text.lower()).strip()
    if re.fullmatch(r'(please )?(stop|end|quit|stop please|stop now|end (the )?(lesson|chat)|i want to stop|lets stop|그만|그만할래|종료)',x):return 'stop'
    if re.search(r'easier|simpler|simplify|rephrase|say (it|that) again|repeat (it|that)|쉽게|다시 말|무슨 뜻|한국어로',x):return 'simplify'
    if re.search(r'^(i (dont|do not) know|no idea|not sure|im not sure|help|i need help|도와|힌트|잘 모|몰라|모르겠)',x):return 'support'
    if re.search(r'change (the )?(subject|topic)|talk about something else|dont want to talk about|rather not talk|다른 주제',x):return 'switch'
    return 'continue'
class Engine:
    def __init__(self,m,*,review=False):
        self.m=m; self.review=review
        self.dialogue=0
        self.feedback=Feedback(m,lambda:self.dialogue>0)
        self.lock=threading.RLock(); self.sessions={};self.seen={};self.limit=threading.BoundedSemaphore(30)
    def sweep(self):
        with self.lock:
            self.feedback.sweep()
            for d,ttl in ((self.sessions,1200),(self.seen,120)):
                for key,obj in list(d.items()):
                    if clock()-obj['at']>ttl:del d[key]
    def hints(self,owner,sid,version,rid):
        with self.lock:
            s=self.sessions.get(sid)
            if not s or s['owner']!=owner:raise PermissionError()
            if s['version']!=version or not s.get('question'):return dict(error=409)
            if s.get('options'):return s['guide']
            if s.get('generating')==version:return dict(error=409)
            s['generating']=version
            snap={**s,'history':list(s['history'])}
        try:
            g=suggest(self.m,snap,rid)
            with self.lock:
                if self.sessions.get(sid) is not s or s['version']!=version:return dict(error=409)
                g.update(sid=sid,version=version,request=s['request'])
                s.update(options=g['suggestions_en'],guide=g)
                return g
        finally:
            with self.lock:
                if s.get('generating')==version:s.pop('generating')
    def handle(self,owner,j):
        if not self.review:raise PermissionError()
        rid=str(uuid.UUID(j['request']))
        op=j['op'];sid=j.get('sid'); key=(owner,rid)
        digest=hashlib.sha256(json.dumps(j,sort_keys=True).encode()).digest()
        with self.lock:
            self.sweep()
            if op=='purge':
                self.feedback.sweep(owner)
                for k in [k for k,v in self.sessions.items() if v['owner']==owner]:del self.sessions[k]
                for k in [k for k in self.seen if k[0]==owner]:del self.seen[k]
                return dict(closed=True)
            if op=='plan':
                c=cards[j['card']]
                return dict(goal=c['goal'],target=c['student_turns'],required=required(c['student_turns']),band=c['band'],card=c['id'],request=rid)
            if op=='close':
                if sid in self.sessions and self.sessions[sid]['owner']!=owner:raise PermissionError()
                self.sessions.pop(sid,None)
                self.feedback.sweep(owner,sid)
                for k in [k for k,v in self.seen.items() if k[0]==owner and v.get('sid')==sid]:del self.seen[k]
                return dict(closed=True)
            if key in self.seen:
                item=self.seen[key]
                if item['digest']!=digest:raise PermissionError()
                if 'response' not in item:return dict(error=409)
                return item['response']
            if op=='open':
                c=cards[j['card']]
                if j['friend'] not in ('Mia','Noah') or len(self.sessions)>=240:raise ValueError()
                sid=str(uuid.uuid4())
                s=dict(owner=owner,friend=j['friend'],card=c,turn=0,version=0,line=c['starter'],history=[],at=clock(),busy=False,helps=0)
                s.update(pairs=[],uncertain=False)
                self.sessions[sid]=s
            else:
                s=self.sessions.get(sid)
                if not s or s['owner']!=owner:raise PermissionError()
                if j['version']!=s['version'] or s['busy']:return dict(error=409)
            if not self.limit.acquire(False):
                if op=='open':del self.sessions[sid]
                return dict(error=429)
            s.update(busy=True,at=clock())
            self.seen[key]=dict(digest=digest,at=clock(),sid=sid)
            if op=='turn':self.dialogue+=1
        try:
            c=s['card'];turn=s['turn'];target=c['student_turns'];v=s['version'];helps=s['helps']
            if op=='open':
                out=dict(action='open',question_en=s['line'],reaction_en='',suggestions_en=c['optional_examples'],keywords_en=c['hint_words'],theme=c['theme'])
            elif op=='turn':
                text=' '.join(j['text'].split())
                if not 0<len(text)<=240 or not re.search('[a-zA-Z가-힣0-9]',text) or re.search(r'[@<>]|https?:|www\.|(?:\d\D{0,3}){5}|password|my (?:real |full )?name|my address|school name|연락처|학교명|주소',text,re.I):raise ValueError()
                act=intent(text)
                if act=='stop':
                    with self.lock:
                        self.sessions.pop(sid,None)
                        for old in [k for k,v in self.seen.items() if v.get('sid')==sid]:del self.seen[old]
                    return dict(closed=True)
                helpme=act in ('support','simplify')
                helps=helps+1 if helpme else 0
                turn+=int(not helpme);v+=1
                out=generate(self.m,s,text,'finish' if turn==target else act,rid)
                out.update(model=model_name,request=rid)
            elif op=='listen':
                n=j['index']
                if not isinstance(n,int) or n not in range(1+len(s['options'])):raise ValueError()
                return dict(line=([s['line']]+s['options'])[n],sid=sid,version=v)
            else:raise ValueError()
            line=' '.join(filter(None,[out['reaction_en'],out['question_en']]))
            out.update(sid=sid,version=v,turn=turn,target=target,line=line,helps=helps,request=rid,
                       goal=c['goal'],required=required(target),card=c['id'],friend=s['friend'])
            with self.lock:
                if sid not in self.sessions:raise PermissionError()
                if op=='turn':
                    s['history'].append((s['line'],text))
                    if not helpme:
                        s['pairs'].append((s.get('question') or c['starter'],text))
                        s['uncertain'] |= act=='switch' or bool(j.get('uncertain'))
                s['request']=rid
                s.update(line=line,turn=turn,version=v,options=out['suggestions_en'],helps=helps,question=out['question_en'] if op=='turn' else '')
                if turn==target:
                    out['feedback_pending']=True
                    self.feedback.queue(owner,out,c,tuple(s['pairs']),s['uncertain'])
                    del self.sessions[sid]
                self.seen[key]['response']=out
                return out
        finally:
            with self.lock:
                s['busy']=False
                if op=='turn':self.dialogue-=1
                if key in self.seen and 'response' not in self.seen[key]:del self.seen[key]
            self.limit.release()

