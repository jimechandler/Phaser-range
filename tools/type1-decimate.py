"""Decimate the Type 1 phaser export to a Quest hero-prop budget.
weld → grid pre-cluster → quadric edge collapse (Garland–Heckbert) with fold-over rejection.
"""
import numpy as np, heapq, pickle, time, sys

def weld(V, F, tol=1e-5):
    P = V[F.reshape(-1)]
    key = np.round(P / tol).astype(np.int64)
    _, inv = np.unique(key, axis=0, return_inverse=True)
    inv = inv.reshape(-1)
    n = inv.max() + 1
    NV = np.zeros((n, 3)); cnt = np.zeros(n)
    np.add.at(NV, inv, P); np.add.at(cnt, inv, 1); NV /= cnt[:, None]
    NF = inv.reshape(-1, 3)
    return NV, dropDegenerate(NF)

def dropDegenerate(F):
    ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
    return F[ok]

def cluster(V, F, cell):
    key = np.floor(V / cell).astype(np.int64)
    _, inv = np.unique(key, axis=0, return_inverse=True)
    inv = inv.reshape(-1)
    n = inv.max() + 1
    NV = np.zeros((n, 3)); cnt = np.zeros(n)
    np.add.at(NV, inv, V); np.add.at(cnt, inv, 1); NV /= cnt[:, None]
    NF = dropDegenerate(inv[F])
    # remove duplicate faces (same vertex set)
    s = np.sort(NF, axis=1)
    _, idx = np.unique(s, axis=0, return_index=True)
    return NV, NF[np.sort(idx)]

def face_quadric(p0, p1, p2):
    n = np.cross(p1 - p0, p2 - p0); a = np.linalg.norm(n)
    if a < 1e-14: return None, 0.0
    n = n / a; d = -np.dot(n, p0)
    p = np.array([n[0], n[1], n[2], d])
    return np.outer(p, p) * a, a

def qem(V, F, target, verbose=''):
    V = V.astype(np.float64).copy(); F = F.astype(np.int64)
    nv = len(V); nf = len(F)
    Q = np.zeros((nv, 4, 4))
    alive = np.ones(nf, dtype=bool)
    vfaces = [set() for _ in range(nv)]
    for i, (a, b, c) in enumerate(F):
        K, area = face_quadric(V[a], V[b], V[c])
        if K is None: alive[i] = False; continue
        Q[a] += K; Q[b] += K; Q[c] += K
        vfaces[a].add(i); vfaces[b].add(i); vfaces[c].add(i)
    # boundary edges get a penalty plane so open edges stay put
    edge_count = {}
    for i in np.nonzero(alive)[0]:
        a, b, c = F[i]
        for e in ((a, b), (b, c), (c, a)):
            k = (min(e), max(e)); edge_count[k] = edge_count.get(k, 0) + 1
    for (a, b), cnt in edge_count.items():
        if cnt == 1:
            # a plane through the edge, perpendicular to an adjacent face
            fi = next(iter(vfaces[a] & vfaces[b]), None)
            if fi is None: continue
            fa, fb, fc = F[fi]
            n = np.cross(V[fb] - V[fa], V[fc] - V[fa]); n /= (np.linalg.norm(n) + 1e-18)
            e = V[b] - V[a]; m = np.cross(e, n); L = np.linalg.norm(m)
            if L < 1e-14: continue
            m /= L; d = -np.dot(m, V[a]); p = np.array([m[0], m[1], m[2], d])
            K = np.outer(p, p) * (np.linalg.norm(e) ** 2) * 10.0
            Q[a] += K; Q[b] += K
    stamp = np.zeros(nv, dtype=np.int64)
    valid = np.ones(nv, dtype=bool)

    def optimal(a, b):
        Qs = Q[a] + Q[b]
        A = Qs[:3, :3]; rhs = -Qs[:3, 3]
        try:
            if abs(np.linalg.det(A)) > 1e-12:
                x = np.linalg.solve(A, rhs)
                # keep it near the edge — far-flung optima make spikes
                mid = (V[a] + V[b]) / 2
                if np.linalg.norm(x - mid) < 2.0 * np.linalg.norm(V[a] - V[b]) + 1e-6:
                    return x, float(np.array([*x, 1]) @ Qs @ np.array([*x, 1]))
        except np.linalg.LinAlgError:
            pass
        best = None
        for x in (V[a], V[b], (V[a] + V[b]) / 2):
            c = float(np.array([*x, 1]) @ Qs @ np.array([*x, 1]))
            if best is None or c < best[1]: best = (x.copy(), c)
        return best

    heap = []
    def push(a, b):
        if a == b: return
        x, c = optimal(a, b)
        heapq.heappush(heap, (c, stamp[a] + stamp[b], a, b))
    seen = set()
    for i in np.nonzero(alive)[0]:
        a, b, c = F[i]
        for e in ((a, b), (b, c), (c, a)):
            k = (min(e), max(e))
            if k not in seen: seen.add(k); push(*k)
    live = int(alive.sum()); t0 = time.time(); collapses = 0
    while live > target and heap:
        c, st, a, b = heapq.heappop(heap)
        if not valid[a] or not valid[b] or st != stamp[a] + stamp[b]: continue
        shared = vfaces[a] & vfaces[b]
        if not shared: continue                      # not an edge any more
        x, _ = optimal(a, b)
        # fold-over check on the faces that survive
        bad = False
        for fi in (vfaces[a] | vfaces[b]) - shared:
            f = F[fi]
            p = [V[f[0]], V[f[1]], V[f[2]]]
            n0 = np.cross(p[1] - p[0], p[2] - p[0])
            q = [x if (v == a or v == b) else V[v] for v in f]
            n1 = np.cross(q[1] - q[0], q[2] - q[0])
            if np.dot(n0, n1) <= 1e-16 * max(1.0, np.dot(n0, n0)) or np.linalg.norm(n1) < 0.1 * np.linalg.norm(n0):
                bad = True; break
        if bad:
            continue
        # collapse b into a
        V[a] = x; Q[a] = Q[a] + Q[b]
        for fi in shared:
            alive[fi] = False; live -= 1
            for v in F[fi]: vfaces[v].discard(fi)
        for fi in list(vfaces[b]):
            f = F[fi]; F[fi] = np.where(f == b, a, f); vfaces[a].add(fi)
        vfaces[b] = set(); valid[b] = False
        stamp[a] += 1; collapses += 1
        ring = set()
        for fi in vfaces[a]:
            for v in F[fi]:
                if v != a: ring.add(v)
        for v in ring: push(min(a, v), max(a, v))
        if verbose and collapses % 20000 == 0:
            print(f'   {verbose}: {live} faces left, {round(time.time()-t0)} s', flush=True)
    keep = np.nonzero(alive)[0]
    NF = F[keep]
    used = np.unique(NF)
    remap = -np.ones(nv, dtype=np.int64); remap[used] = np.arange(len(used))
    return V[used], remap[NF]

if __name__ == '__main__':
    raw = pickle.load(open('/home/claude/t1/raw.pkl', 'rb'))
    V = raw['V']
    keep = { 'PHASER TOP GUARD': 2300, 'PHASER REAR': 2100, 'PHASER HANDLE FRONT': 2700, 'PHASER ROTATEY': 800, 'PHASER ROTATEY RED': 350 }
    out = {}
    for name, target in keep.items():
        F = raw['parts'][name]['F']
        t0 = time.time()
        v, f = weld(V, F)
        v, f = cluster(v, f, 0.0006)
        print(f'{name}: {len(F)} → weld/cluster {len(f)} faces, {len(v)} verts ({round(time.time()-t0,1)} s)', flush=True)
        v, f = qem(v, f, target, verbose=name)
        print(f'   → {len(f)} faces, {len(v)} verts ({round(time.time()-t0,1)} s)', flush=True)
        out[name] = {'V': v, 'F': f, 'mat': raw['parts'][name]['mat']}
    pickle.dump(out, open('/home/claude/t1/decimated.pkl', 'wb'))
    print('total faces', sum(len(p['F']) for p in out.values()), 'verts', sum(len(p['V']) for p in out.values()))
