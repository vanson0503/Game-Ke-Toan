"""Optional Chrome smoke test. Uses an isolated temporary browser profile."""
from pathlib import Path
import os
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
CHROME = os.environ.get("CHROME_PATH", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
CHECK = r"""
<script>
let smokeAttempts=0;
const smokeTimer=setInterval(()=>{
  try {
    if(!renderer || !$('creator').open) {
      if(++smokeAttempts>50)throw Error('Game did not start');
      return;
    }
    clearInterval(smokeTimer);
    profile.displayName='Test Player';
    $('creator-form').requestSubmit();
    document.querySelector('[data-menu="quiz"]').click();
    $('quiz-type').value='scenario';$('quiz-level').value='hard';
    document.querySelector('[data-quiz-start]').click();
    const q=quizBank.questions.find(x=>x.question===$('quiz-question').textContent);
    if(!q || q.type!=='scenario' || q.level!=='hard')throw Error('Wrong question');
    const button=[...document.querySelectorAll('[data-quiz-choice]')].find(b=>b.textContent===q.options[q.answer]);
    if(!button)throw Error('Missing answer');
    button.click();
    if(!profile.quizSeen.includes(q.id) || !$('modal-title').textContent.includes('Hoàn thành'))throw Error('Answer not saved');
    document.body.dataset.smoke='passed';
  } catch(e) {
    clearInterval(smokeTimer);document.body.dataset.smoke='failed: '+e.message;
  }
},100);
</script>
"""

with tempfile.TemporaryDirectory() as tmp:
    directory = Path(tmp)
    html = (ROOT/"multiplayer.html").read_text(encoding="utf-8")
    page = directory/"smoke.html"
    page.write_text(html.replace("</body>", CHECK+"</body>"), encoding="utf-8")
    result = subprocess.run(["node",str(ROOT/"tools"/"headless_smoke.mjs"),str(page)],
                            env={**os.environ,"CHROME_PATH":CHROME},timeout=60)
    raise SystemExit(result.returncode)
