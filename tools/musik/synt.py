#!/usr/bin/env python3
"""Liv Sim 2 – egna instrument för lugn bakgrundsmusik (numpy, inga samplingar) och fyra exempellåtar.
Kör: python3 tools/musik/synt.py <regn|gitarr|moln|kaffe> <ut.wav>"""
import sys, wave
import numpy as np
SR = 44100
PC = dict(C=0, Db=1, D=2, Eb=3, E=4, F=5, Gb=6, G=7, Ab=8, A=9, Bb=10, B=11); PC['C#'] = 1; PC['F#'] = 6; PC['G#'] = 8
def midi(n): return PC[n[:-1]] + 12 * (int(n[-1]) + 1)
def hz(n): return 440 * 2 ** (((midi(n) if isinstance(n, str) else n) - 69) / 12)
rng = np.random.default_rng(7)

# ---- instrument: varje funktion ger en mono-ton ----
def tid(d): return np.arange(int(d * SR)) / SR
def slapp(x, d, rel):  # tonen släpps efter d sekunder
    t = np.arange(len(x)) / SR; return x * np.where(t < d, 1, np.exp(-(t - d) / rel))
def ansats(x, a): n = max(2, int(a * SR)); x[:n] *= .5 - .5 * np.cos(np.pi * np.arange(n) / n); return x
def elpiano(n, d, v):
    f = hz(n); t = tid(min(d + 1.2, 6)); I = (.55 + 1.35 * v) * (260 / max(f, 200)) ** .5
    y = np.sin(2 * np.pi * f * t + I * np.exp(-t / .55) * np.sin(2 * np.pi * f * 1.0006 * t)) * np.exp(-t / (2.6 * (260 / f) ** .4))
    y += .09 * v * np.sin(2 * np.pi * f * 7.02 * t) * np.exp(-t / .07) + .18 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t / .5)
    return ansats(slapp(y, d, .22), .006) * v
def piano(n, d, v):  # filtdämpat piano
    f = hz(n); t = tid(min(d + 1.8, 8)); y = np.zeros(len(t))
    for k in range(1, 11):
        fk = f * k * np.sqrt(1 + .0004 * k * k)
        if fk > 5000: break
        a = k ** -1.5 * np.exp(-fk / (1500 + 2200 * v)); dk = 3.4 * (220 / f) ** .5 / (1 + .35 * (k - 1))
        for det, w in ((-.35, .5), (.35, .5)): y += a * w * np.sin(2 * np.pi * (fk + det) * t + k) * np.exp(-t / dk)
    duns = lagpass(rng.standard_normal(int(.05 * SR)), 320) * np.exp(-tid(.05) / .012); y[:len(duns)] += .22 * duns
    return ansats(slapp(y, d, .3), .012) * v * 1.5
def nylon(n, d, v):
    f = hz(n); t = tid(min(d + .8, 5)); y = np.zeros(len(t)); p = .23
    for k in range(1, 15):
        fk = f * k * np.sqrt(1 + .00006 * k * k)
        if fk > 6000: break
        y += np.sin(k * np.pi * p) * k ** -1.25 * np.exp(-fk / (2400 + 2200 * v)) * np.sin(2 * np.pi * fk * t) * np.exp(-t / (1.7 * (200 / f) ** .5 / (1 + .28 * (k - 1))))
    kn = lagpass(rng.standard_normal(int(.02 * SR)), 1500) * np.exp(-tid(.02) / .004); y[:len(kn)] += .1 * v * kn
    return ansats(slapp(y, d, .12), .003) * v * 1.5
def matta(n, d, v, ljus=700, a=1.1):
    f = hz(n); t = tid(d + 2.2); y = np.zeros(len(t))
    for det in (-.0035, 0, .0031):
        fas = rng.random() * 6
        for k in range(1, 9):
            fk = f * k * (1 + det); y += k ** -1.1 * np.exp(-fk / ljus) * np.sin(2 * np.pi * fk * t + fas * k)
    return ansats(slapp(y, d, .8), a) * v * .5
def bas(n, d, v):
    f = hz(n); t = tid(d + .35); y = np.sin(2 * np.pi * f * t) + .32 * np.sin(4 * np.pi * f * t) * np.exp(-t / .5) + .1 * np.sin(6 * np.pi * f * t) * np.exp(-t / .2)
    return ansats(slapp(y * np.exp(-t / 1.9), d, .07), .012) * v
def flojt(n, d, v):  # mjuk visslande ton med luft och vibrato
    f = hz(n); t = tid(d + .4); vib = .0045 * np.clip((t - .25) / .5, 0, 1) * np.sin(2 * np.pi * 4.9 * t); ph = 2 * np.pi * np.cumsum(f * (1 + vib)) / SR
    y = np.sin(ph) + .13 * np.sin(2 * ph) + .04 * np.sin(3 * ph); luft = bandpass(rng.standard_normal(len(t)), f * .9, f * 2.4) * .05
    return ansats(slapp(y + luft, d, .12), .07) * v * .7
def spektrum(x, H): X = np.fft.rfft(x); return np.fft.irfft(X * H(np.fft.rfftfreq(len(x), 1 / SR)), len(x))
def lagpass(x, fc, o=2): return spektrum(x, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * o)))
def hogpass(x, fc, o=2): return spektrum(x, lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * o)))
def bandpass(x, a, b): return hogpass(lagpass(x, b), a)
def kagge(v): t = tid(.35); return ansats(np.sin(2 * np.pi * (46 * t + 60 * .035 * (1 - np.exp(-t / .035)))) * np.exp(-t / .11), .004) * v
def virvel(v): t = tid(.3); return (bandpass(rng.standard_normal(len(t)), 700, 4200) * np.exp(-t / .075) * .55 + .5 * np.sin(2 * np.pi * 185 * t) * np.exp(-t / .05)) * v
def kant(v): t = tid(.12); return ansats((np.sin(2 * np.pi * 1650 * t) * .5 + np.sin(2 * np.pi * 820 * t)) * np.exp(-t / .014), .001) * v
def hatt(v, d=.035): t = tid(.2); return hogpass(lagpass(rng.standard_normal(len(t)), 9500), 5200) * np.exp(-t / d) * v
def visp(v, d=.32): t = tid(d + .1); return bandpass(rng.standard_normal(len(t)), 1800, 6500) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.6 * v

# ---- mixern ----
class Lat:
    def __init__(s, bpm, takter, svaj=.0, slag=4): s.b = 60 / bpm; s.slag = slag; s.svaj = svaj; s.n = int((takter * slag * s.b + 5) * SR); s.sp = {}; s.kick = []
    def t(s, takt, slag):  # svaj: varannan åttondel kommer lite senare
        r = slag % 1; q = slag + (s.svaj * (1 - abs(r - .5) * 2) if s.svaj else 0); return (takt * s.slag + q) * s.b
    def lagg(s, sp, y, t, pan=0, manskligt=.008):
        i = max(0, int((t + rng.normal(0, manskligt)) * SR)); A = s.sp.setdefault(sp, np.zeros((2, s.n + SR * 9))); a = (pan + 1) * np.pi / 4
        A[0, i:i + len(y)] += y * np.cos(a); A[1, i:i + len(y)] += y * np.sin(a)
    def ton(s, sp, f, n, takt, slag, d, v, pan=0, h=.008, **k): s.lagg(sp, f(n, d * s.b, v * rng.uniform(.9, 1.08), **k), s.t(takt, slag), pan, h)
    def mix(s, niva, rum, ut, duk=(), brus=.0, tak=9000, rt=2.2, wow=.0012, ljus=9, slut=True):  # ljus: dB lyft i diskanten, så att melodin hörs i en mobilhögtalare
        N = s.n; torr = np.zeros((2, N)); vat = np.zeros((2, N))
        g = np.ones(N)
        for k in s.kick:
            i = int(k * SR); m = min(N - i, int(.32 * SR)); g[i:i + m] = np.minimum(g[i:i + m], 1 - .22 * np.exp(-np.arange(m) / SR / .11))
        for k, A in s.sp.items():
            A = A[:, :N] * niva.get(k, 1) * (g if k in duk else 1); torr += A; vat += A * rum.get(k, .15)
        # rumsklang: brus som klingar ut, diskanten dör först; 22 ms fördröjning så att anslagen hörs klart
        L = int(rt * 1.6 * SR); t = np.arange(L) / SR; M = 2 ** int(np.ceil(np.log2(N + L)))
        for c in (0, 1):
            ir = lagpass(rng.standard_normal(L), 1100) * np.exp(-6.9 * t / rt) + .35 * bandpass(rng.standard_normal(L), 1100, 5000) * np.exp(-6.9 * t / (rt * .45)); ir *= np.minimum(1, t / .012); ir = np.r_[np.zeros(int(.022 * SR)), ir][:L]; ir /= np.sqrt((ir ** 2).sum())
            torr[c] += np.fft.irfft(np.fft.rfft(hogpass(vat[c], 180), M) * np.fft.rfft(ir, M), M)[:N]
        x = torr
        if brus:  # svagt skivknaster
            for c in (0, 1): x[c] += lagpass(rng.standard_normal(N), 2500, 1) * .0012 * brus
            for i in rng.integers(0, N - 200, int(N / SR * 5)): y = bandpass(np.r_[rng.standard_normal(3), np.zeros(125)], 1200, 6000) * brus * rng.uniform(.004, .022); x[:, i:i + 128] += y * np.array([[rng.random()], [rng.random()]])
        x = np.stack([spektrum(x[c], lambda f: 10 ** ((ljus * np.clip(np.log2(np.maximum(f, 1) / 450) / 2.2, 0, 1) - 3 * np.clip(np.log2(260 / np.maximum(f, 1)), 0, 1)) / 20)) for c in (0, 1)])
        if wow: tt = np.arange(N); w = tt + SR * wow * (np.sin(2 * np.pi * .43 * tt / SR) + .35 * np.sin(2 * np.pi * 1.9 * tt / SR + 1)); x = np.stack([np.interp(w, tt, x[c]) for c in (0, 1)])
        x = np.stack([hogpass(lagpass(x[c], tak, 1), 38) for c in (0, 1)]); x /= np.percentile(np.abs(x), 99.9); x = np.tanh(x * .75) / .75
        f = np.ones(N); m = int((3.5 if slut else .5) * SR); f[-m:] = np.cos(np.linspace(0, np.pi / 2, m)) ** 2; x *= f; x *= .8 / np.abs(x).max()
        with wave.open(ut, 'wb') as W: W.setnchannels(2); W.setsampwidth(2); W.setframerate(SR); W.writeframes((x.T * 32767).astype('<i2').tobytes())

def mel(L, sp, f, takt0, takter, v, pan=0, **k):
    for i, T in enumerate(takter):
        for slag, n, d in T: L.ton(sp, f, n, takt0 + i, slag, d, v, pan, .012, **k)

# ---- låtarna ----
def regn(ut):  # lo-fi: elpiano, mjuka trummor som ligger lite efter, skivknaster
    L = Lat(74, 19, .11)
    K = dict(Fm9=('F2', 'Ab3 C4 Eb4 G4'), Bb13=('Bb1', 'Ab3 C4 D4 G4'), Eb=('Eb2', 'G3 Bb3 D4 F4'), Cm9=('C2', 'Bb3 D4 Eb4 G4'), Ab=('Ab1', 'G3 Bb3 C4 Eb4'), Gm7=('G1', 'F3 Bb3 D4'), Bbs=('Bb1', 'Ab3 C4 Eb4 F4'), Db=('Db2', 'F3 Ab3 C4 Eb4'))
    A = 'Fm9 Bb13 Eb Cm9 Ab Gm7 Fm9 Bbs'.split(); Bd = 'Ab Gm7 Cm9 Eb Db Cm9 Fm9 Bbs'.split(); prog = ['Eb', 'Bbs'] + A + Bd + ['Eb']
    for i, k in enumerate(prog):
        b, c = K[k]; c = c.split(); sist = i == len(prog) - 1
        for j, n in enumerate(c):
            L.ton('ep', elpiano, n, i, .03 * j, 3.8 if sist else 1.6, .42, (j - 1.5) * .18)
            if not sist: L.ton('ep', elpiano, n, i, (2.5 if i % 2 else 1.75) + .02 * j, 1.1, .27, (j - 1.5) * .18)
            L.ton('matta', matta, n, i, 0, 4, .1, (j - 1.5) * .5, ljus=500)
        if i >= 2 or sist:
            L.ton('bas', bas, b, i, 0, 3.6 if sist else 1.6, .6)
            if not sist: L.ton('bas', bas, midi(b) + (12 if i % 2 else 7), i, 2.5, .9, .42); L.ton('bas', bas, midi(K[prog[i + 1]][0]) + (-1 if i % 4 == 3 else 2), i, 3.5, .4, .3)
        if 2 <= i < len(prog) - 1:
            for s, v in ((0, .8), (2.5, .6)) + (((1.75, .35),) if i % 2 else ()): t = L.t(i, s); L.kick.append(t); L.lagg('tr', kagge(v), t, 0, .004)
            for s in (1, 3): L.lagg('tr', virvel(.3), L.t(i, s) + .018, .08, .004)
            for s in range(8): L.lagg('hh', hatt((.1 if s % 2 else .16) * rng.uniform(.7, 1.1)), L.t(i, s / 2), .25)
    M = [[(1, 'G4', .5), (1.5, 'C5', .5), (2, 'Bb4', 1.6)], [(1.5, 'G4', .5), (2, 'F4', .5), (2.5, 'G4', 1.3)], [(1, 'Bb4', .5), (1.5, 'D5', .5), (2, 'C5', .5), (2.5, 'Bb4', 1.3)], [],
         [(1, 'C5', .5), (1.5, 'Eb5', .5), (2, 'D5', .5), (2.5, 'C5', 1.2)], [(1.5, 'Bb4', .5), (2, 'D5', 1.6)], [(.5, 'C5', .5), (1, 'Ab4', .5), (1.5, 'G4', 2)], [(2, 'F4', .5), (2.5, 'G4', .5), (3, 'Bb4', 1)]]
    mel(L, 'mel', piano, 2, M, .5, .12)
    N = [[(0, 'Eb5', 1.4), (1.5, 'C5', .5), (2, 'Bb4', 1.6)], [(1, 'D5', .5), (1.5, 'F5', .5), (2, 'D5', 1.6)], [(0, 'Eb5', .5), (.5, 'D5', .5), (1, 'Bb4', .5), (1.5, 'G4', 2)], [],
         [(1, 'C5', .5), (1.5, 'Eb5', .5), (2, 'F5', 1.7)], [(1, 'Eb5', .5), (1.5, 'D5', .5), (2, 'Bb4', 1.6)], [(1, 'C5', .5), (1.5, 'Ab4', .5), (2, 'G4', 1.8)], [(1.5, 'F4', .5), (2, 'Ab4', .5), (2.5, 'G4', .5), (3, 'F4', 1)], [(0, 'G4', 3.5)]]
    mel(L, 'mel', piano, 10, N, .52, .12)
    L.mix(dict(ep=.46, matta=.8, bas=.5, tr=.8, hh=1.5, mel=1.0), dict(ep=.22, matta=.4, bas=.02, tr=.08, hh=.1, mel=.38), ut, ('ep', 'matta'), 1, 7500)
def gitarr(ut):  # nylongitarr i solsken, mjuk stråkmatta, vissling i andra halvan, bara lätta tag på slagverket
    L = Lat(80, 20)
    K = dict(D=('D3', 'A3 D4 E4 F#4'), Bm=('B2', 'F#3 A3 D4 E4'), G=('G2', 'D3 B3 D4 A4'), A=('A2', 'E3 A3 D4 E4'), Em=('E2', 'B2 G3 D4 F#4'), Fsm=('F#2', 'C#3 A3 C#4 E4'))
    prog = 'D G D G  D Bm G A D Bm Em A  G Fsm Em A G Fsm Em D'.split()
    for i, k in enumerate(prog):
        b, c = K[k]; c = c.split(); sist = i == len(prog) - 1
        if sist:
            for j, n in enumerate([b] + c): L.ton('git', nylon, n, i, .09 * j, 4, .6, -.15)
        else:
            L.ton('git', nylon, b, i, 0, 2, .62, -.15); L.ton('git', nylon, b, i, 2, 2, .46, -.15)
            for s, j in zip((.5, 1, 1.5, 2, 2.5, 3, 3.5), (1, 2, 3, 1, 2, 3, 2) if i % 2 else (0, 2, 1, 3, 2, 1, 2)): L.ton('git', nylon, c[j], i, s, 1.4, .44 if s % 1 else .5, -.15)
        if i >= 4:
            for j, n in enumerate(c[1:]): L.ton('matta', matta, n, i, 0, 4, .16, (j - 1) * .6, ljus=650)
            L.ton('bas', bas, midi(b) - (12 if midi(b) > 44 else 0), i, 0, 3.4 if sist else 2.3, .4)
        if 4 <= i < len(prog) - 1:
            for s in (1, 3): L.lagg('tr', visp(.2, .16), L.t(i, s) - .05, .2)
            L.lagg('tr', kagge(.35), L.t(i, 0), 0)
            for s in (.5, 1.5, 2.5, 3.5): L.lagg('tr', hatt(.05, .05), L.t(i, s), -.3)
    A = [[(1, 'F#5', 1), (2, 'E5', .5), (2.5, 'D5', 1.3)], [(1, 'D5', .5), (1.5, 'E5', .5), (2, 'F#5', 1.8)], [(1, 'B4', .5), (1.5, 'D5', .5), (2, 'A4', 1.8)], [], [(1, 'F#5', 1), (2, 'A5', .5), (2.5, 'F#5', 1.3)], [(1, 'E5', .5), (1.5, 'D5', .5), (2, 'B4', 1.8)], [(1, 'G4', .5), (1.5, 'B4', .5), (2, 'D5', 1.8)], [(2, 'E5', 1.8)]]
    mel(L, 'ep', elpiano, 4, A, .4, .2)
    Bm = [[(0, 'B4', 1), (1, 'D5', 1), (2, 'A5', 1.9)], [(0, 'E5', 1.5), (1.5, 'F#5', .5), (2, 'C#5', 1.8)], [(0, 'D5', 1), (1, 'E5', .5), (1.5, 'F#5', .5), (2, 'E5', 1.8)], [(0, 'E5', 3)], [(0, 'D5', 1), (1, 'B4', 1), (2, 'A5', 1.9)], [(0, 'F#5', 1.5), (1.5, 'E5', .5), (2, 'C#5', 1.8)], [(0, 'B4', 1), (1, 'D5', 1), (2, 'E5', 1.9)], [(0, 'D5', 3.4)]]
    mel(L, 'flo', flojt, 12, Bm, .3, .1)
    L.mix(dict(git=.6, matta=.9, bas=.55, tr=1.1, ep=1.0, flo=1.0), dict(git=.22, matta=.45, bas=.02, tr=.15, ep=.4, flo=.5), ut, (), 0, 10500, 2.0, .0004)
def moln(ut):  # drömsk och nästan stillastående: stora mattor, glest filtpiano, inga trummor
    L = Lat(58, 15)
    K = dict(C=('C2', 'G3 B3 D4 E4'), Am=('A1', 'G3 B3 C4 E4'), F=('F2', 'A3 C4 E4 G4'), Em=('E2', 'G3 B3 D4'), Dm=('D2', 'A3 C4 E4 F4'), G=('G1', 'G3 C4 D4'))
    prog = 'C F C F  Am F C G  Am Em F Dm  F G C'.split()
    for i, k in enumerate(prog):
        b, c = K[k]; c = c.split()
        for j, n in enumerate(c): L.ton('matta', matta, n, i, 0, 4, .2, (j - 1.5) * .55, .03, ljus=620, a=1.9); L.ton('luft', matta, midi(n) + 12, i, .5, 3, .05, (1.5 - j) * .6, .03, ljus=1500, a=2.2)
        L.ton('bas', bas, b, i, 0, 3.8, .4); L.ton('bas', matta, midi(b) + 12, i, 0, 4, .18, ljus=260, a=1.2)
        if i >= 1:
            for s, n in zip((0, .75, 1.5), [c[0], c[-2], c[-1]] if i % 2 else [c[-1], c[1], c[0]]): L.ton('pi', piano, n, i, s, 3, .3, -.2, .02)
    M = {2: [(2, 'G5', 2)], 3: [(1, 'E5', .75), (1.75, 'C5', 2)], 4: [(2, 'B4', .5), (2.5, 'C5', .5), (3, 'E5', 2)], 5: [(2, 'A4', 2)], 6: [(1, 'D5', .5), (1.5, 'E5', .5), (2, 'G5', 2.5)], 7: [(2, 'D5', 2)], 8: [(1, 'E5', .5), (1.5, 'G5', .5), (2, 'B5', 2)], 9: [(1, 'G5', 1), (2, 'D5', 2)], 10: [(1, 'C5', .5), (1.5, 'E5', .5), (2, 'A5', 2)], 11: [(1, 'F5', .5), (1.5, 'E5', .5), (2, 'C5', 2)], 12: [(1.5, 'A4', .5), (2, 'C5', 2)], 13: [(1, 'D5', 1), (2, 'G4', 2)], 14: [(1, 'E5', 3)]}
    for i, T in M.items(): mel(L, 'pi', piano, i, [T], .42, .15)
    L.mix(dict(matta=.8, luft=1.3, bas=.45, pi=.85), dict(matta=.55, luft=.8, bas=.1, pi=.7), ut, (), .35, 8000, 4.2, .0016)
def kaffe(ut):  # långsam bossa: nylongitarr i synkoper, ståbas, vispar, elpianomelodi
    L = Lat(104, 27)
    K = dict(Dm=('D2', 'F3 A3 C4 E4'), G=('G1', 'F3 A3 B3 E4'), C=('C2', 'E3 G3 B3 D4'), A=('A1', 'G3 C#4 E4'), F=('F2', 'E3 A3 C4'), E=('E2', 'D3 G3 B3'), Am=('A1', 'G3 C4 E4'))
    prog = 'C A Dm G  Dm G C A Dm G C C  F E Am Am Dm G C A  Dm G C A Dm G C'.split()
    for i, k in enumerate(prog):
        b, c = K[k]; c = c.split(); sist = i == len(prog) - 1; m = midi(b)
        for s, d in ([(0, 4)] if sist else ((0, 1.2), (1.5, .8), (3, .8)) if i % 2 == 0 else ((.5, .9), (2, .8), (3.5, .6))):
            for j, n in enumerate(c): L.ton('git', nylon, n, i, s + .025 * j, d, .42 if s == 0 else .34, -.25)
        if i >= 2: L.ton('bas', bas, m, i, 0, 3.6 if sist else 1.4, .58)
        if i >= 2 and not sist: L.ton('bas', bas, m + (7 if m < 32 else -5), i, 1.5, .5, .32); L.ton('bas', bas, m + (7 if m < 32 else -5), i, 2, 1.4, .5); L.ton('bas', bas, m, i, 3.5, .5, .34)
        if 4 <= i < len(prog) - 1:
            for s in range(4): L.lagg('tr', visp(.17 if s % 2 else .11, .3), L.t(i, s) - .06, .25 * (-1) ** s)
            for s in ((0, 1.5, 3) if i % 2 == 0 else (1, 2.5)): L.lagg('kant', kant(.13), L.t(i, s), .3)
            L.lagg('tr', kagge(.3), L.t(i, 0), 0); L.lagg('tr', kagge(.22), L.t(i, 2), 0)
    M = {4: [(0, 'A4', 1.5), (1.5, 'C5', .5), (2, 'E5', 2)], 5: [(.5, 'D5', .5), (1, 'B4', 1), (2, 'A4', 1.8)], 6: [(0, 'G4', 1.5), (1.5, 'B4', .5), (2, 'D5', 2)], 7: [(.5, 'C#5', .5), (1, 'A4', 2.5)], 8: [(0, 'F4', 1.5), (1.5, 'A4', .5), (2, 'C5', 2)], 9: [(.5, 'B4', .5), (1, 'A4', .5), (1.5, 'E4', 2)], 10: [(0, 'G4', 3.5)],
         12: [(0, 'A4', 1), (1, 'C5', .5), (1.5, 'E5', 2.4)], 13: [(.5, 'D5', .5), (1, 'B4', 2.5)], 14: [(0, 'C5', 1), (1, 'B4', .5), (1.5, 'G4', 2.4)], 16: [(0, 'A4', 1), (1, 'C5', .5), (1.5, 'E5', 1), (2.5, 'D5', 1.4)], 17: [(0, 'E5', 1), (1, 'D5', .5), (1.5, 'B4', 2)], 18: [(0, 'D5', 1.5), (1.5, 'B4', .5), (2, 'G4', 2)], 19: [(1, 'E4', .5), (1.5, 'G4', .5), (2, 'A4', 1.8)],
         20: [(0, 'A4', 1.5), (1.5, 'C5', .5), (2, 'E5', 2)], 21: [(.5, 'D5', .5), (1, 'B4', 1), (2, 'A4', 1.8)], 22: [(0, 'G4', 1.5), (1.5, 'B4', .5), (2, 'D5', 2)], 23: [(1, 'C#5', 2.5)], 24: [(0, 'C5', 1), (1, 'A4', .5), (1.5, 'F4', 2)], 25: [(1, 'A4', .5), (1.5, 'B4', 2)], 26: [(0, 'G4', 3.5)]}
    for i, T in M.items(): mel(L, 'ep', elpiano, i, [T], .5, .2)
    L.mix(dict(git=.6, bas=.45, tr=1.1, kant=1.3, ep=.85), dict(git=.18, bas=.03, tr=.18, kant=.3, ep=.32), ut, (), .3, 9500, 1.6, .0005)
if __name__ == '__main__': dict(regn=regn, gitarr=gitarr, moln=moln, kaffe=kaffe)[sys.argv[1]](sys.argv[2])
