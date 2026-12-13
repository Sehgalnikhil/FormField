"""Local process replacement acceptance test, using a temporary SQLite file and upload directory."""
import json
import os
from contextlib import contextmanager
from pathlib import Path
import sqlite3
import subprocess
import tempfile
import time
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
BASE = 'http://127.0.0.1:18411'

def request(path, data=None, method=None):
    body = json.dumps(data).encode() if data is not None else None
    with urlopen(Request(BASE+path, body, {'Content-Type':'application/json'},method=method), timeout=5) as response:
        return json.load(response)

@contextmanager
def server(folder):
    env = {**os.environ, 'FORMFIELD_DB_PATH':str(folder/'db'), 'FORMFIELD_UPLOADS_DIR':str(folder/'uploads'), 'TURSO_DATABASE_URL':'','CLOUDINARY_CLOUD_NAME':''}
    proc = subprocess.Popen([str(ROOT/'backend/.venv/bin/python'),'-m','uvicorn','main:app','--port','18411'],cwd=ROOT/'backend',env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        for _ in range(50):
            if proc.poll() is not None: raise RuntimeError('Fixture server exited')
            try:
                if request('/api/health')['database']=='sqlite': break
            except OSError: time.sleep(.1)
        else: raise RuntimeError('Fixture server unavailable')
        yield
    finally:
        proc.terminate()
        proc.wait(timeout=10)

with tempfile.TemporaryDirectory() as folder_name:
    folder = Path(folder_name)
    with server(folder):
        form=request('/api/forms',{'title':'Restart fixture','questions':[{'id':'note','type':'short_text','title':'Note'}]})
        route='/api/forms/'+form['id']
        theme={**form['theme'],'background':'#456789'}
        request(route,{'theme':theme},'PUT')
        request(route+'/publish',{},'POST')
        public='/api/public/forms/'+form['slug']
        for endpoint, limit, filename in [(public+'/upload',10,'large.txt'),('/api/media/upload',4,'large.png')]:
            result=subprocess.run(['curl','-sS','-o','/dev/null','-w','%{http_code}','-F','file=@-;filename='+filename,BASE+endpoint],input=b'a'*(limit*1024*1024+1),stdout=subprocess.PIPE,check=True)
            assert result.stdout==b'413', (endpoint,result.stdout)
        request(public+'/partial',{'answers':{'note':'partial'},'sessionId':'partial-test'})
        from concurrent.futures import ThreadPoolExecutor
        def submit(_):
            return request(public+'/responses',{'answers':{'note':'complete'},'sessionId':'complete-test'})
        with ThreadPoolExecutor(max_workers=3) as workers:
            receipts=list(workers.map(submit,range(3)))
        assert receipts[0]==receipts[1]==receipts[2]
        upload=json.loads(subprocess.check_output(['curl','-fsS','-F','file=@-;filename=audit.txt;type=text/plain',BASE+public+'/upload'],input=b'Original audit file'))
    with server(folder):
        assert request(public)['theme']['background']=='#456789'
        rows=request(route+'/responses')['responses']
        assert len(rows)==2
        assert {r['answers']['note'] for r in rows}=={'partial','complete'}
        assert sum(r['isPartial'] for r in rows)==1
        assert urlopen(BASE+upload['url']).read()==b'Original audit file'
    with sqlite3.connect(folder/'db') as db:
        assert db.execute('PRAGMA integrity_check').fetchone()==('ok',)
        assert not db.execute('PRAGMA foreign_key_check').fetchall()
    print('PASS local process replacement: published form, custom theme, partial and completed responses, uploaded bytes, SQLite integrity and foreign keys')
