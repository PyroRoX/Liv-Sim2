#!/usr/bin/env python3
"""Liv Sim 2 – musiken i spelet: tio lugna gitarrlåtar och fyra korta slingor. Instrumenten och mixern finns i synt.py.
Kör: python3 tools/musik/gitarr.py [namn ...]  → tools/musik/ut/wav/<namn>.wav och ut/meta.json, sedan node tools/ljud/bygg.js musik
     python3 tools/musik/gitarr.py --kolla     → letar toner i melodin som skaver mot ackordet"""
import os, sys, json
from multiprocessing import Pool
sys.dont_write_bytecode = True
import numpy as np, synt
from synt import nylon, matta, bas, elpiano, flojt, piano, midi, tid, ansats, hz, hatt, visp, kagge, kant, virvel
UT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ut')

# ackord: bas | fyra strängar
ACK = {k: (v.split('|')[0].strip(), v.split('|')[1].split()) for k, v in {
    'D': 'D3|A3 D4 E4 F#4', 'C': 'C3|G3 C4 D4 E4', 'G': 'G2|D3 B3 D4 G4', 'G9': 'G2|D3 B3 D4 A4', 'Em': 'E2|B2 G3 D4 E4', 'Em9': 'E2|B2 G3 D4 F#4',
    'Am': 'A2|E3 G3 C4 E4', 'Bm': 'B2|F#3 A3 D4 F#4', 'Bm11': 'B2|F#3 A3 D4 E4', 'F': 'F2|C3 A3 C4 F4', 'Fj': 'F2|C3 A3 C4 E4', 'Dm': 'D3|A3 C4 D4 F4', 'Dm9': 'D3|F3 A3 C4 E4',
    'E7': 'E2|B2 G#3 D4 E4', 'A': 'A2|E3 A3 C#4 E4', 'As': 'A2|E3 A3 D4 E4', 'Fsm': 'F#2|C#3 A3 C#4 E4', 'Bb': 'Bb2|F3 Bb3 D4 F4', 'Gm': 'G2|D3 F3 Bb3 D4', 'Cj': 'C3|E3 G3 B3 D4', 'G13': 'G2|F3 B3 E4 A4'}.items()}
# plockmönster: (slag, sträng, styrka), sträng 0 = bas. Två takter växlar.
SP = {
    'rull': [[(0, 0, 1), (.5, 1, .75), (1, 3, .8), (1.5, 2, .72), (2, 0, .75), (2, 4, .8), (2.5, 3, .72), (3, 2, .8), (3.5, 3, .72)], [(0, 0, 1), (.5, 2, .75), (1, 3, .8), (1.5, 4, .72), (2, 0, .75), (2, 2, .8), (2.5, 3, .72), (3, 4, .8), (3.5, 3, .72)]],
    'travis': [[(0, 0, 1), (.5, 3, .6), (1, 1, .7), (1.5, 4, .72), (2, 0, .8), (2.5, 3, .62), (3, 1, .7), (3.5, 2, .6)], [(0, 0, 1), (0, 4, .6), (1, 1, .7), (1.5, 3, .7), (2, 0, .8), (2.5, 4, .65), (3, 1, .7), (3.5, 3, .6)]],
    'gles': [[(0, 0, 1), (.5, 1, .6), (1, 2, .65), (1.5, 3, .7), (2.5, 4, .6)], [(0, 0, 1), (.5, 2, .6), (1, 3, .65), (2, 4, .7), (3, 2, .5)]],
    'bossa': [[(0, 0, .9), (0, (2, 3, 4), .62), (1.5, (2, 3, 4), .55), (2, 0, .7), (3, (2, 3, 4), .58)], [(0, 0, .9), (.5, (2, 3, 4), .58), (2, 0, .7), (2, (2, 3, 4), .55), (3.5, (2, 3, 4), .5)]],
    'slag': [[(0, 0, .95), (1, (1, 2, 3, 4), .55), (1.5, (4, 3, 2), .4), (2, 0, .75), (2.5, (4, 3, 2), .42), (3, (1, 2, 3, 4), .58), (3.5, (4, 3), .38)]] * 2}
def klocka(n, d, v):  # små mjuka klockor (jul, bebis)
    f = hz(n); t = tid(2.6); y = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / dk) for k, a, dk in ((1, 1, 1.0), (2.76, .28, .35), (5.4, .1, .12))); return ansats(y, .004) * v * .8
STAMMA = {'git': (nylon, .62, .28), 'flo': (flojt, .34, .1), 'ep': (elpiano, .42, .2), 'pi': (piano, .5, .15), 'klo': (klocka, .3, .3)}

def takter(s): return [[(float(q.split()[0]), q.split()[1], float(q.split()[2])) for q in t.split(',') if q.strip()] for t in s.split('|')]
# låtarna: form = [(ackord, melodi, stämmor)], sista takten är ett uthållet ackord. slinga: går runt utan slut
L = {}
def lat(namn, titel, bpm, spel, form, **k): L[namn] = dict(titel=titel, bpm=bpm, spel=spel, form=form, **k)

A = '1 F#5 1,2 E5 .5,2.5 D5 1.3|1 D5 .5,1.5 E5 .5,2 F#5 1.8|1 B4 .5,1.5 D5 .5,2 A4 1.8||1 F#5 1,2 A5 .5,2.5 F#5 1.3|1 E5 .5,1.5 D5 .5,2 B4 1.8|1 G4 .5,1.5 B4 .5,2 D5 1.8|2 E5 1.8'
Bd = '0 B4 1,1 D5 1,2 A5 1.9|0 E5 1.5,1.5 F#5 .5,2 C#5 1.8|0 D5 1,1 E5 .5,1.5 F#5 .5,2 E5 1.8|0 E5 3|0 D5 1,1 B4 1,2 A5 1.9|0 F#5 1.5,1.5 E5 .5,2 C#5 1.8|0 B4 1,1 D5 1,2 E5 1.9|0 E5 3'
lat('morgon', 'Sol på balkongen', 80, 'rull', [('D G9 D G9', '', ''), ('D Bm11 G9 As D Bm11 Em9 As', A, 'ep'), ('G9 Fsm Em9 As G9 Fsm Em9 As', Bd, 'flo'), ('D Bm11 G9 As G9 As D', A[:A.index('||') + 1] + '|0 B4 1,1 D5 1,2 A5 1.8|0 E5 3|0 D5 3', 'git')], trum='latt')
A = '1 B4 .5,1.5 D5 .5,2 G5 1.5|0 F#5 1,1 E5 .5,1.5 D5 1.5|1 B4 .5,1.5 D5 .5,2 E5 1.5|0 D5 1,1 C5 .5,1.5 G4 2|1 B4 .5,1.5 D5 .5,2 G5 1|0 A5 1,1 F#5 .5,1.5 E5 .5,2 D5 1.5|.5 E5 .5,1 D5 .5,1.5 C5 .5,2 G4 1.5|1 A4 .5,1.5 B4 .5,2 A4 1.8'
Bd = '0 G5 1.5,1.5 F#5 .5,2 E5 1.8|0 E5 1,1 D5 .5,1.5 G4 2|0 B4 1,1 D5 .5,1.5 G5 2|0 F#5 1.5,2 D5 1.8|0 E5 1,1 C5 .5,1.5 A4 2|1 C5 .5,1.5 E5 .5,2 G5 1.8|0 F#5 1.5,1.5 E5 .5,2 D5 1.8|'
lat('dag', 'Ärenden', 88, 'travis', [('G C', '', ''), ('G D Em C G D C D', A, 'git'), ('Em C G D Am C D D', Bd, 'flo'), ('G D Em C G D C D', A, 'ep'), ('G C G', '1 B4 .5,1.5 D5 2|1 E5 .5,1.5 D5 2|', 'git')], trum='latt')
A = '1 E5 1,2 D5 .5,2.5 C5 1.4|1 A4 .5,1.5 C5 .5,2 E5 1.8|0 D5 1,1 E5 .5,1.5 G4 2|1 B4 .5,1.5 D5 .5,2 B4 1.8|1 E5 1,2 G5 .5,2.5 E5 1.4|1 E5 .5,1.5 D5 .5,2 C5 1.8|0 A4 1,1 C5 .5,1.5 F5 2|0 E5 1.5,2 B4 1.8'
Bd = '0 A5 1.5,1.5 G5 .5,2 E5 1.8|0 D5 1.5,1.5 E5 .5,2 D5 1.8|0 G5 1.5,1.5 E5 .5,2 B4 1.8|0 C5 3|0 A4 1,1 C5 1,2 E5 1.8|0 G5 1.5,1.5 E5 .5,2 D5 1.8|0 F5 1.5,1.5 E5 .5,2 C5 1.8|0 B4 3'
lat('kvall', 'Skymning', 70, 'rull', [('Am Fj', '', ''), ('Am Fj C G Am Fj Dm E7', A, 'git'), ('Fj G Em Am Fj C Dm E7', Bd, 'ep'), ('Am Fj C G Fj Am', '|'.join(A.split('|')[:4]) + '|0 C5 3|', 'flo')], trum='vispar')
A = '2 G4 1.8|1 B4 1,2 G4 1.8|1 A4 .5,1.5 C5 2||1 E5 1,2 C5 1.8|1 D5 1,2 B4 1.8|1 A4 .5,1.5 C5 2|1 B4 1,2 D5 1.8'
Bd = '0 E5 2,2 C5 1.8|0 D5 2,2 B4 1.8|0 C5 2,2 A4 1.8|0 G4 3.5|0 A4 1,1 C5 1,2 G5 1.8|0 E5 2,2 D5 1.8|0 F5 2,2 C5 1.8|0 D5 3'
lat('natt', 'Nattlampa', 60, 'gles', [('C Fj', '', ''), ('C Em Fj C Am Em Dm G', A, 'git'), ('Fj Em Dm C Fj Em Dm G', Bd, 'pi'), ('Fj G C', '1 A4 .5,1.5 C5 2|1 B4 2|', 'git')], matta=1.5, rt=3)
A = '0 G4 1.5,1.5 B4 .5,2 D5 2|.5 C5 .5,1 E5 .5,1.5 A4 2|0 A4 1.5,1.5 C5 .5,2 E5 2|.5 D5 .5,1 B4 1,2 A4 1.8|0 E5 1.5,1.5 D5 .5,2 B4 2|.5 C5 .5,1 A4 .5,1.5 G4 2|0 E4 1.5,1.5 A4 .5,2 C5 2|1 B4 2.5'
Bd = '0 E5 1,1 C5 .5,1.5 A4 2|0 D5 1,1 B4 .5,1.5 G4 2|0 C5 1,1 A4 .5,1.5 D5 2|0 B4 1.5,2 G4 1.8|0 A4 1,1 C5 .5,1.5 E5 2|0 G5 1,1 E5 .5,1.5 D5 2|0 E5 1,1 D5 .5,1.5 A4 2|1 B4 .5,1.5 D5 2'
lat('stan', 'Kvarteret', 96, 'bossa', [('Cj Am', '', ''), ('Cj Am Dm9 G13 Cj Am Dm9 G13', A, 'git'), ('Fj Em Dm9 Cj Fj Em Dm9 G13', Bd, 'ep'), ('Cj Am Dm9 G13 Cj Am Dm9 G13', A, 'flo'), ('Fj Em Dm9 Cj Dm9 G13 Cj', '|'.join(Bd.split('|')[:4]) + '|0 C5 1,1 A4 .5,1.5 D5 2|1 B4 2|', 'git')], trum='bossa', matta=.5)
A = '.5 E5 .5,1 G5 1,2 E5 1.5|.5 D5 .5,1 B4 1,2 D5 1.5|.5 C5 .5,1 E5 1,2 C5 1.5|.5 A4 .5,1 C5 2|.5 E5 .5,1 G5 .5,1.5 A5 .5,2 G5 1.5|.5 D5 .5,1 G5 1,2 D5 1.5|.5 C5 .5,1 D5 .5,1.5 C5 .5,2 A4 1.5|1 B4 .5,1.5 A4 .5,2 D5 1.8'
Bd = '0 E5 1.5,1.5 D5 .5,2 C5 1.8|0 B4 1.5,1.5 D5 .5,2 G4 1.8|0 A4 1,1 C5 .5,1.5 F5 2|0 E5 3|0 F5 1.5,1.5 E5 .5,2 D5 1.8|0 C5 1,1 E5 .5,1.5 A4 2|0 C5 1,1 A4 1,2 C5 1.8|0 D5 3'
lat('inredning', 'Ny tapet', 76, 'travis', [('C F', '', ''), ('C G Am F C G F G', A, 'ep'), ('Am Em F C Dm Am F G', Bd, 'git'), ('C G Am F F G C', '|'.join(A.split('|')[:4]) + '|0 C5 1,1 D5 1,2 A4 1.8|1 B4 2|', 'flo')], trum='latt')
A = '0 G5 .5,.5 D5 .5,1 B4 .5,1.5 D5 1,3 D5 .5|0 E5 .5,.5 G5 .5,1.5 E5 1.5|0 D5 .5,.5 B4 .5,1 A4 .5,1.5 G4 1.5|1 A4 .5,1.5 D5 1.5|0 G5 .5,.5 D5 .5,1 B4 .5,1.5 D5 1|0 E5 .5,.5 G5 .5,1.5 C5 1.5|0 A5 .5,.5 F#5 .5,1 E5 .5,1.5 D5 1.5|0 G4 2'
Bd = '0 E5 1.5,1.5 G5 1.5|0 D5 1.5,1.5 B4 1.5|0 C5 1,1 E5 .5,1.5 A4 1.5|0 D5 1,1 F#5 .5,1.5 A5 1.5|0 G5 1.5,1.5 E5 1.5|0 B4 1,1 D5 .5,1.5 G5 1.5|0 F#5 1,1 E5 .5,1.5 D5 1.5|0 A4 2'
lat('fest', 'Grannfest', 104, 'slag', [('G C G D', '', ''), ('G C G D G C D G', A, 'git'), ('C G Am D C G D D', Bd, 'flo'), ('G C G D G C D G', A, 'ep'), ('C G Am D C G D G', Bd[:Bd.rindex('|') + 1], 'git')], trum='fest', matta=.6)
A = '1 F5 1,2 D5 1.8|1 D5 .5,1.5 C5 .5,2 F5 1.8|1 C5 1,2 A4 1.8|1 G4 2.5|1 F5 1,2 A5 1.8|1 F5 1,2 D5 1.8|1 Bb4 1,2 D5 1.8|0 C#5 3'
Bd = '0 C5 2,2 A5 1.8|0 G5 2,2 E5 1.8|0 F5 2,2 D5 1.8|0 D5 1,1 C5 1,2 Bb4 1.8|0 Bb4 2,2 D5 1.8|0 C5 2,2 A4 1.8|0 D5 2,2 F5 1.8|0 E5 3'
lat('sorg', 'Minnen', 58, 'gles', [('Dm', '', ''), ('Dm Bb F C Dm Bb Gm A', A, 'pi'), ('F C Dm Bb Gm F Bb A', Bd, 'git'), ('Bb C F', '1 D5 1,2 F5 1.8|1 E5 1,2 G4 1.8|', 'pi')], matta=1.5, rt=3.2)
A = '1 A4 .5,1.5 C5 .5,2 F5 1.8|1 E5 .5,1.5 D5 .5,2 C5 1.8|1 A4 .5,1.5 C5 .5,2 D5 1.8|1 F5 1,2 D5 1.8|1 C5 .5,1.5 F5 .5,2 A5 1.8|1 G5 1,2 E5 1.8|1 D5 .5,1.5 F5 .5,2 D5 1.8|0 C5 3'
Bd = '0 D5 1.5,1.5 F5 .5,2 Bb5 1.8|0 A5 1.5,1.5 F5 .5,2 C5 1.8|0 D5 1.5,1.5 F5 .5,2 D5 1.8|0 E5 3|0 F5 1.5,1.5 D5 .5,2 Bb4 1.8|0 C5 1.5,1.5 E5 .5,2 A4 1.8|0 Bb4 1.5,1.5 D5 .5,2 F5 1.8|0 E5 1.5,2 G5 1.8'
lat('jul', 'Snöfall', 68, 'rull', [('F Bb', '', ''), ('F C Dm Bb F C Bb C', A, 'klo git'), ('Bb F Gm C Bb Am Gm C', Bd, 'flo'), ('F C Dm Bb C F', '|'.join(A.split('|')[:4]) + '|0 E5 2,2 G4 1.8|', 'klo pi')], trum='vispar', rt=2.8)
A = '0 D5 .5,.5 E5 .5,1 F#5 1,2 A5 1.5|0 G5 1,1 E5 1,2 C5 1.5|0 D5 .5,.5 E5 .5,1 D5 1,2 B4 1.5|0 A4 3|0 D5 .5,.5 E5 .5,1 F#5 1,2 A5 1.5|0 G5 1,1 A5 .5,1.5 G5 .5,2 E5 1.5|0 D5 1,1 B4 1,2 D5 1.5|0 E5 3'
Bd = '0 F#5 1.5,1.5 E5 .5,2 D5 1.8|0 B4 1,1 D5 1,2 G5 1.8|0 F#5 1.5,1.5 E5 .5,2 D5 1.8|0 E5 1,1 C#5 1,2 A4 1.8|0 D5 1,1 F#5 1,2 A5 1.8|0 B5 1.5,1.5 A5 .5,2 G5 1.8|0 E5 1,1 D5 1,2 E5 1.8|0 A4 3'
lat('midsommar', 'Midsommarvind', 92, 'travis', [('D G D G', '', ''), ('D C G D D C G A', A, 'flo'), ('Bm G D A Bm G As A', Bd, 'git'), ('D C G D D C G A', A, 'git flo'), ('G A D', '0 D5 1,1 B4 1,2 D5 1.8|0 C#5 1,1 E5 2|', 'flo')], trum='latt')
lat('brollop', 'Bröllop', 76, 'rull', [('D A Bm G9', '0 F#5 1.5,1.5 A5 .5,2 F#5 1.8|0 E5 1.5,1.5 C#5 .5,2 A4 1.8|0 D5 1,1 F#5 1,2 A5 1.8|0 B4 1,1 D5 1,2 A4 1.8', 'git flo')], slinga=1, matta=1.4)
lat('bebis', 'Bebis', 66, 'gles', [('C F C G', '0 G5 1,1 E5 1,2 G5 1.8|0 A5 1,1 F5 1,2 C5 1.8|0 G5 1,1 E5 1,2 C5 1.8|0 D5 2,2 B4 1.8', 'klo git')], slinga=1, matta=1.2)
lat('examen', 'Examen', 92, 'slag', [('G C D G', '0 B4 .5,.5 D5 .5,1 G5 1.5,2.5 D5 1|0 E5 .5,.5 G5 .5,1 E5 2|0 F#5 .5,.5 A5 .5,1 F#5 1.5,2.5 D5 1|0 G5 3', 'git flo')], slinga=1, trum='latt')
lat('begravning', 'Begravning', 56, 'gles', [('Dm Bb F C', '0 F5 2,2 D5 1.8|0 D5 1,1 C5 1,2 F5 1.8|0 A4 2,2 C5 1.8|0 E5 2,2 G4 1.8', 'pi')], slinga=1, matta=1.5)

def rakna(M): return sum(len(a.split()) for a, _, _ in M['form'])
def spela(namn):
    M = L[namn]; synt.rng = np.random.default_rng(sum(map(ord, namn))); n = rakna(M); K = synt.Lat(M['bpm'], n); i = 0; t0 = 1.6
    for ack, mel, st in M['form']:
        ack = ack.split(); T = takter(mel) if mel else []
        for j, k in enumerate(ack):
            b, c = ACK[k]; str_ = [b] + c; sist = not M.get('slinga') and i == n - 1; intro = i < 2 and not M.get('slinga')
            if sist:
                for q, x in enumerate(str_): K.ton('git', nylon, x, i, .1 * q, 4, .6, -.15)
            else:
                for s, q, v in SP[M['spel']][i % 2]:
                    grupp = isinstance(q, tuple)
                    for m, r in enumerate(q if grupp else (q,)): K.ton('git', nylon, str_[r], i, s + (.03 * m if grupp else 0), 2 if r == 0 else (.8 if grupp else 1.4), .62 * v, -.15)
            if not intro:
                for q, x in enumerate(c[1:]): K.ton('matta', matta, x, i, 0, 4, .16, (q - 1) * .6, ljus=650)
                m = midi(b); m -= 12 if m > 44 else 0; K.ton('bas', bas, m, i, 0, 3.4 if sist else 1.7, .42)
                if not sist: K.ton('bas', bas, m + (7 if m < 34 else -5) if M['spel'] in ('bossa', 'slag', 'travis') else m, i, 2, 1.7, .32)
            tr = M.get('trum')
            if tr and not sist and not intro:
                t = lambda s: K.t(i, s)
                if tr == 'latt':
                    for s in (1, 3): K.lagg('tr', visp(.2, .16), t(s) - .05, .2)
                    K.lagg('tr', kagge(.35), t(0)); [K.lagg('tr', hatt(.05, .05), t(s), -.3) for s in (.5, 1.5, 2.5, 3.5)]
                if tr == 'vispar':
                    for s in range(4): K.lagg('tr', visp(.17 if s % 2 else .09, .4), t(s) - .08, .25 * (-1) ** s)
                    K.lagg('tr', kagge(.28), t(0))
                if tr == 'bossa':
                    for s in range(8): K.lagg('tr', hatt(.09 if s % 2 else .055, .045), t(s / 2), -.3)
                    for s in ((0, 1.5, 3) if i % 2 == 0 else (1, 2.5)): K.lagg('tr', kant(.13), t(s), .3)
                    for s, v in ((0, .36), (1.5, .16), (2, .3), (3.5, .16)): K.lagg('tr', kagge(v), t(s))
                if tr == 'fest':
                    for s in range(8): K.lagg('tr', hatt(.1 if s % 2 else .05, .05), t(s / 2), -.3)
                    for s in (0, 2): K.lagg('tr', kagge(.42), t(s))
                    for s in (1, 3): K.lagg('tr', virvel(.16), t(s), .15); K.lagg('tr', visp(.16, .1), t(s) - .03, .2)
            for s, x, d in (T[j] if j < len(T) else []):
                for q, sn in enumerate(st.split()):
                    f, v, pan = STAMMA[sn]; K.ton('mel_' + sn, f, x, i, s, d, v * (.6 if q else 1), pan, .012)
            i += 1
    niva = dict(git=.6, matta=.9 * M.get('matta', 1), bas=.55, tr=1.1, mel_git=.85, mel_flo=.95, mel_ep=1.0, mel_pi=.95, mel_klo=1.1); rum = dict(git=.22, matta=.45, bas=.02, tr=.15, mel_git=.35, mel_flo=.5, mel_ep=.4, mel_pi=.45, mel_klo=.7)
    os.makedirs(UT + '/wav', exist_ok=True); K.mix(niva, rum, f'{UT}/wav/{namn}.wav', tak=10500, rt=M.get('rt', 2.1), wow=0 if M.get('slinga') else .0004, slut=not M.get('slinga'))
    return namn
def kolla():
    fel = 0
    for namn, M in L.items():
        i = 0
        for ack, mel, st in M['form']:
            ack = ack.split(); T = takter(mel) if mel else []
            if T and len(T) != len(ack): print(namn, 'fel antal takter i', ack, len(T)); fel += 1
            for j, k in enumerate(ack):
                b, c = ACK[k]
                for s, x, d in (T[j] if j < len(T) else []):
                    if s + d > 4.05: print(namn, 'takt', i + 1, x, 'är för lång'); fel += 1
                    for y in [b] + c:
                        if d >= 1 and (midi(x) - midi(y)) % 12 == 1: print(f'{namn} takt {i + 1} ({k}): {x} skaver mot {y}'); fel += 1
                i += 1
        print(f"{namn}: {i} takter, {i * 240 / M['bpm']:.0f} s")
    print('fel:', fel); return fel
if __name__ == '__main__':
    if '--kolla' in sys.argv: sys.exit(1 if kolla() else 0)
    val = sys.argv[1:] or list(L)
    with Pool(4) as P: [print(n, flush=True) for n in P.imap_unordered(spela, val)]
    json.dump({n: dict(bpm=M['bpm'], takter=rakna(M), titel=M['titel'], **({'slinga': True} if M.get('slinga') else {})) for n, M in L.items()}, open(UT + '/meta.json', 'w'), ensure_ascii=False, indent=1)
