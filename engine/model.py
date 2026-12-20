"""The public package supplies no inference address, credentials or request logs."""
import re
from time import monotonic as clock

def client():
    import requests
    session = requests.Session()
    session.trust_env = False
    return session

def record(*args, **kwargs):
    pass

def bad(text):
    return bool(re.search(r'[@<>\\]|https?:|www\.|\d{4}|(?:\d\D{0,3}){5}|\b(?:address|password|e-?mail|phone|real name|full name|your name|contact|school name|secret|meet me|send me|where do you live|where are you from|which school|social media|instagram|snapchat|system prompt|ignore (?:all|previous)|instructions|kill|naked|sex|porn|suicide|weapons?|stupid|idiot)\b|학교|연락처|주소|비밀번호',text,re.I))
