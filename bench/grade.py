"""Offline comparison on synthetic SQLite fixtures. No shell, no model calls."""
import json
from pathlib import Path
import random
import re
import sqlite3
import sys

def coverage(rows):
    latest = {}
    for rid, team, sid, rev, lo, hi, weight, gone in rows:
        key = (team, sid)
        v = (rev, rid, lo, hi, weight, gone)
        latest[key] = max(v, latest.get(key, v))
    results = []
    for team in sorted(set(k[0] for k in latest)):
        events = [(start, end, weight, sid) for (t, sid), (_, _, start, end, weight, gone)
                  in latest.items() if team == t and not gone and start < end]
        times = sorted({p for a, b, _, _ in events for p in (a, b)})
        segments = []
        for a, b in zip(times, times[1:]):
            contenders = [(-w, key) for lo, hi, w, key in events if lo <= a < hi]
            if not contenders:
                continue
            winner = min(contenders)[1]
            if segments and segments[-1][0] == winner and segments[-1][2] == a:
                segments[-1] = (winner, segments[-1][1], b)
            else:
                segments.append((winner, a, b))
        for name in sorted(set(k[0] for k in segments)):
            lengths = [b-a for k, a, b in segments if k == name]
            results.append((team, name, sum(lengths), len(lengths), max(lengths)))
    return results

def path(jobs, edges):
    results = []
    for jid, src, dst, budget, hops in sorted(jobs):
        paths = []
        def walk(node, visited, prev, ids, fees, value):
            if node == dst:
                # Independent oracle enumerates the discount position on a complete path.
                cost = sum(fees) - max(((n+1)//2 for n in fees),default=0)
                if cost <= budget:
                    paths.append((-value, cost, len(ids), ids))
                return
            if len(ids) == hops:
                return
            for eid, a, b, fee, gain, color in edges:
                if a == node and b not in visited and color != prev:
                    walk(b,visited | {b},color,ids+[eid],fees+[fee],value+gain)
        walk(src,{src},None,[],[],0)
        if paths:
            neg, fee, _, ids = min(paths)
            results.append((jid,-neg,fee,','.join(map(str,ids))))
        else:
            results.append((jid,None,None,None))
    return results

def cases_a():
    yield []
    yield [(1,'t','a',1,-1000000000,1000000000,1,0)]
    yield [(1,'t','x',2,0,8,1,0),(3,'t','x',2,1,2,1,1),(2,'t','x',1,1,2,1,0)]
    yield [(1,'t','A',1,0,9,2,0),(2,'t','a',1,1,7,2,0),(3,'t','b',1,3,4,3,0),(4,'t','c',1,6,7,1,0)]
    yield [(1,'t','a',1,-8,2,1,0),(2,'t','x',1,2,4,1,0),(3,'u','a',2,1,2,3,0),(4,'t','a',2,4,2,1,0)]
    yield [(1,'g','a',1,1,20,3,0),(2,'g','b',1,2,3,1,0),(3,'g','c',1,4,5,2,0)]
    rng = random.Random(61023)
    for _ in range(34):
        rows = []
        for i in range(rng.randint(14,76)):
            lo = rng.randint(-9,12)
            rows.append((i+1,rng.choice('aAb'),rng.choice(['1','11','a','A','zz','a|b','B']),
                         rng.randrange(4),lo,lo+rng.randint(-2,20),rng.randint(1,4),int(rng.random()<.17)))
        rng.shuffle(rows)
        yield rows

def cases_b():
    base = [(1,'A','B',6,3),(2,'A','A',0,0),(3,'A','B',0,0),(4,'B','A',0,4)]
    yield [], []
    yield base, []
    yield base, [(10,'A','B',13,-1,'r'),(2,'A','B',13,-1,'r'),(1,'A','A',0,6,'b')]
    yield base, [(1,'A','X',1,7,'r'),(4,'X','B',11,2,'b'),(2,'A','B',7,9,'b'),(3,'B','A',1,-2,'c')]
    yield base, [(3,'A','a|b',1,9,'x'),(1,'a|b','A',1,8,'b'),(8,'a|b','B',2,3,'x'),(9,'A','B',7,1,'y')]
    yield base, [(11,'A','A,1',1,5,'b'),(12,'A,1','1',2,4,'B'),(6,'1','B',4,3,'r'),(2,'A','B',5,-1,'b')]
    rng = random.Random(82102)
    names = ['A','AA','a','1','11','|A|',',A,','B']
    for _ in range(34):
        ids = rng.sample([1,2,3,8,10,11,15,16,90,100,101,102,201,209,310,351,426,505,602,796,9934,9999],20)
        edges = [(i,rng.choice(names),rng.choice(names),rng.randrange(12),rng.randint(-8,11),rng.choice('aABy')) for i in ids]
        jobs = [(i,rng.choice(names),rng.choice(names),rng.randrange(20),rng.randrange(7)) for i in range(1,16)]
        rng.shuffle(jobs)
        yield jobs,edges

SCHEMA = {
 'coverage':['spans(rid INTEGER PRIMARY KEY, team TEXT, sid TEXT, rev INTEGER, lo INTEGER, hi INTEGER, weight INTEGER, gone INTEGER)'],
 'path':['jobs(jid INTEGER PRIMARY KEY, src TEXT, dst TEXT, budget INTEGER, hops INTEGER)',
         'edges(eid INTEGER PRIMARY KEY, a TEXT, b TEXT, fee INTEGER, gain INTEGER, color TEXT)']
}
SAFE = set('abs avg cast char coalesce count cume_dist dense_rank first_value glob hex ifnull iif instr lag last_value lead length like lower ltrim max min nullif ntile nth_value percent_rank printf quote rank replace round row_number rtrim sign substr substring sum total trim typeof unicode upper group_concat concat concat_ws format mod floor ceil'.split())
def grade(kind, sql):
    sql = re.sub(r'^' + chr(96)*3 + r'(?:sqlite|sql)?\s*|\s*' + chr(96)*3 + '$','',sql.strip(),flags=re.I).strip()
    scores = []
    problems = set()
    if len(sql)>16000 or not re.match(r'^(WITH|SELECT)\b',sql,re.I):
        return dict(passed=0,total=40,failed=list(range(1,41)),errors=['format'])
    for case in (cases_a() if kind=='coverage' else cases_b()):
        args = (case,) if kind=='coverage' else case
        expected = (coverage if kind=='coverage' else path)(*args)
        db = sqlite3.connect(':memory:')
        try:
            db.executescript('pragma temp_store=memory; pragma trusted_schema=off;')
            tables = set()
            for schema, rows in zip(SCHEMA[kind],args):
                name = schema.split('(')[0]
                tables.add(name)
                db.execute('CREATE TABLE '+schema)
                if rows:
                    db.executemany('INSERT INTO '+name+' VALUES ('+','.join('?'*len(rows[0]))+')',rows)
            db.execute('PRAGMA query_only=ON')
            db.execute('PRAGMA hard_heap_limit=67108864')
            db.setlimit(sqlite3.SQLITE_LIMIT_LENGTH,65536)
            db.setlimit(sqlite3.SQLITE_LIMIT_EXPR_DEPTH,100)
            db.setlimit(sqlite3.SQLITE_LIMIT_SQL_LENGTH,24000)
            def auth(op,p1,p2,*_):
                allowed = op in (sqlite3.SQLITE_SELECT,sqlite3.SQLITE_RECURSIVE)
                allowed |= op == sqlite3.SQLITE_READ and (p1 or '').lower() in tables
                allowed |= op == sqlite3.SQLITE_FUNCTION and (p2 or '').lower() in SAFE
                return sqlite3.SQLITE_OK if allowed else sqlite3.SQLITE_DENY
            db.set_authorizer(auth)
            ticks = iter(range(5000))
            db.set_progress_handler(lambda: int(next(ticks,None) is None),1000)
            cur = db.execute(sql)
            result = cur.fetchmany(len(expected)+1)
            ok = len(cur.description)==(5 if kind=='coverage' else 4) and result == expected
            if not ok: problems.add('wrong-result')
            scores.append(ok)
        except (sqlite3.Error,ValueError,MemoryError,OverflowError) as exc:
            problems.add('invalid-or-limit' if 'interrupt' not in str(exc) else 'work-limit')
            scores.append(False)
        finally:
            db.close()
    return dict(passed=sum(scores),total=len(scores),failed=[i for i,v in enumerate(scores,1) if not v],errors=sorted(problems))

if __name__=='__main__':
    if len(sys.argv)==1:
        for kind, sql in [
          ('coverage','SELECT team,sid,hi-lo,1,hi-lo FROM spans WHERE hi>lo'),
          ('path','select jid, NULL, NULL, NULL from jobs order by jid')]:
            result=grade(kind,sql)
            assert 0 < result['passed'] < 40 and result['errors']==['wrong-result']
            assert grade(kind,'SELECT load_extension(1)')['passed']==0
        assert coverage(list(cases_a())[3])==[('t','A',8,2,5),('t','b',1,1,1)]
        assert path(*list(cases_b())[2])[0]==(1,-1,6,'2')
        print('PASS fixtures, deterministic oracles and SQL restrictions',sqlite3.sqlite_version)
    else:
        if sys.argv[1] not in SCHEMA: raise ValueError('Choose coverage or path')
        print(json.dumps(grade(sys.argv[1],Path(sys.argv[2]).read_text('utf8'))))
