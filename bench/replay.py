"""Verify the archived materials offline without an account or a live gateway."""
from hashlib import sha256
from pathlib import Path
import json
from grade import grade

ROOT = Path(__file__).resolve().parent


def check(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return sha256(data).hexdigest()


def replay():
    data = json.loads((ROOT / 'measurements.json').read_bytes())
    rows = data['records']
    check(len(rows) == data['limit'] == 6, 'request count')
    check(digest((ROOT / 'grade.py').read_bytes()) == data['grader'], 'grader')
    check([[r['task'], r['requested']] for r in rows] == data['ids'], 'request order')
    for index, task in enumerate(('coverage', 'path')):
        prompt = (ROOT / (task + '.txt')).read_text('utf8').strip()
        check(digest(prompt.encode()) == data['hashes'][index], task)
        p, *workers = [x for x in rows if x['task'] == task]
        sol, flash = sorted(workers, key=lambda r: r['requested'], reverse=True)
        check(sol['actual'] == sol['requested'] == 'gpt-6.2-sol', 'executor')
        check(p['actual'] == p['requested'] == 'gpt-6.3-astra', 'planner')
        check(flash['requested'] == 'deepseek-v4.1-flash' and flash['score'] is None, 'missing sample')
        check(p['effort'] == data['planner'] and sol['effort'] == data['executor'], 'effort')
        plan = (ROOT / 'answers' / (task + '-astra.txt')).read_bytes()
        answer = (ROOT / 'answers' / (task + '-sol.sql')).read_bytes()
        check(digest(plan) == p['digest'] and digest(answer) == sol['digest'], 'answer bytes')
        plan_input = data['planNote'] + '\n\n' + prompt
        worker_input = data['workNote'] + '\n\n' + prompt + '\n\n规划参考\n' + plan.decode('utf8')
        check(digest(plan_input.encode()) == p['promptHash'], 'planning prompt')
        check(digest(worker_input.encode()) == sol['promptHash'] == flash['promptHash'], 'paired prompt')
        result = grade(task, answer.decode('utf8'))
        check(result['passed'] == sol['score'] == result['total'] == 40, result)
        print(task, 'Sol: 40/40', 'Flash: N/A', 'recorded ms:', p['ms'] + sol['ms'])


if __name__ == '__main__':
    replay()
