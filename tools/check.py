# one command before any release: build, syntax, markup sanity, then the browser tests.  python3 /home/claude/tools/check.py [--quick]
import subprocess,re,sys,os,collections,time
ROOT='/home/claude/piano-redesign';SRC=ROOT+'/src';T='/home/claude/test'
ok=True
def step(name,fn):
    global ok
    t=time.time();r=fn();print(('PASS ' if r[0] else 'FAIL ')+name.ljust(34)+f'{time.time()-t:5.1f}s  '+r[1]);ok&=r[0]
def build():
    o=subprocess.run(['python3','build.py'],cwd=ROOT,capture_output=True,text=True);return (o.returncode==0,o.stdout.strip()[-60:] if o.returncode==0 else o.stderr[-300:])
def syntax():
    o=subprocess.run(['node','--check','/tmp/all.js'],capture_output=True,text=True);return (o.returncode==0,'ok' if o.returncode==0 else o.stderr[-400:])
def ids():
    body=open(SRC+'/body.html').read();c=collections.Counter(re.findall(r'\bid="([^"]+)"',body));d=[k for k,v in c.items() if v>1]
    return (not d,'duplicate ids: '+', '.join(d[:8]) if d else f'{len(c)} ids, no duplicates')
def refs():
    body=open(SRC+'/body.html').read();js=''.join(open(os.path.join(SRC,f)).read() for f in os.listdir(SRC) if f.endswith('.js'))
    have=set(re.findall(r'\bid="([^"]+)"',body))|set(re.findall(r'\bid="([^"$]+)"',js))|set(re.findall(r"\.id\s*=\s*'([^']+)'",js))
    want=set(re.findall(r"\$\('#([A-Za-z][\w-]*)'\)",js));miss=sorted(w for w in want if w not in have)
    return (len(miss)<=12,f'{len(want)} element lookups, {len(miss)} not found statically'+(': '+', '.join(miss[:10]) if miss else ''))
def server():
    subprocess.run(['sh',T+'/srv.sh']);return (True,'http://localhost:8766')
def test(name,script,needles=('PASS',),timeout=400,args=()):
    def f():
        try:o=subprocess.run(['python3',script,*args],cwd=T,capture_output=True,text=True,timeout=timeout)
        except subprocess.TimeoutExpired:return (False,'timeout')
        out=o.stdout+o.stderr;good=all(n in out for n in needles) and 'FAIL' not in out and 'Traceback' not in out
        last=[l for l in out.strip().splitlines() if l.strip()][-1:] ;return (good,(last[0][:110] if last else ''))
    step(name,f)
step('build',build);step('javascript syntax',syntax);step('unique element ids',ids);step('element lookups',refs);step('local server',server)
test('every page opens (smoke)','smoke.py')
test('Noire MIDI path','t71_noire.py')
test('new looks render','t72_looks.py')
test('ACRCloud key check','t77_acr.py',needles=('Access Secret',))
test('ACRCloud says why it failed','t84_acrwhy.py',needles=('ACRWHY PASS',))
test('MuseScore links on song cards','t90_mslinks.py',needles=('MSLINKS PASS',))
step('debug build for song tests',lambda:(subprocess.run(['sh','/home/claude/tools/build_dbg.sh']).returncode==0,'index_dbg.html'))
test('repeated key in wait mode','t91_repeat_wait.py',needles=('REPEAT WAIT PASS',))
test('each key reaches Noire once','t92_midi_once.py',needles=('MIDI ONCE PASS',))
test('coach explains what, why and how to fix','t93_coach_explain.py',needles=('COACH EXPLAIN PASS',))
test('score reader on 43 MuseScore files','t94_mxl_reader.py',needles=('MXL READER PASS',))
test('MIDI with SysEx starts on time','t95_midi_sysex.py',needles=('SYSEX PASS',))
test('fast runs stay even in My Songs','t96_even_runs.py',needles=('EVEN RUNS PASS',))
test('hands move like a pianist','t97_real_hands.py',needles=('REAL HANDS PASS',))
test('iPad screen through the desktop app','t98_ipad_screen.py',needles=('IPAD SCREEN PASS',))
test('warm look like the TikTok','t99_warm_look.py',needles=('WARM LOOK PASS',))
test('phone videos through the desktop app','t100_phone_videos.py',needles=('PHONE VIDEOS PASS',))
test('colour picker','t101_color_picker.py',needles=('COLOR PICKER PASS',))
test('Noire pedal never sticks','t102_noire_pedal.py',needles=('NOIRE PEDAL PASS',))
test('iPad draws the studio itself','t103_ipad_draw.py',needles=('IPAD DRAW PASS',))
test('Short notes: the song never cuts your keys, keeps its own sustain on Noire, library leftovers tidied','t104_short_notes.py',needles=('SHORT NOTES PASS',))
test('Library fixes: tempo changes, all mazurkas, hands on 3+ staves, K. 545, levels','t105_library_fixes.py',needles=('LIBRARY FIXES PASS',))
test('Chords: written symbols shown, contradictions fixed, detection 85%+','t106_chords.py',needles=('CHORDS PASS',))
test('Coach looks up a missing piece and compares when the file arrives','t107_coach_lookup.py',needles=('COACH LOOKUP PASS',))
test('Keys light in their note hand colour','t108_key_colour.py',needles=('KEY COLOUR PASS',))
test('Play from outside (shortcut) and while minimised','t109_outside_play.py',needles=('OUTSIDE PLAY PASS',))
test('MIDI that never answers is reported after 6 s','t110_midi_stuck.py',needles=('MIDI STUCK PASS',))
test('Review my take: wrong presses, pedal, clean copy','t111_review.py',needles=('REVIEW PASS',))
test('Edit a note yourself in the review','t112_edit_note.py',needles=('EDIT NOTE PASS',))
test('Review a song nobody has the score of (model)','t113_review_free.py',needles=('REVIEW FREE PASS',))
test('Play along with your own pedal on Noire','t114_play_along_pedal.py',needles=('PLAY ALONG PEDAL PASS',))
test('Review: wrong song open, «مو هي؟», safe re-pedal','t115_review_wrong_ref.py',needles=('WRONG REF PASS',))
test('Play in Roblox (notes to keys)','t116_roblox.py',needles=('ROBLOX PASS',))
test('Soft pause and stop at the end of the phrase','t117_soft_stop.py',needles=('SOFT STOP PASS',))
test('A resting foot does not lift the song pedal','t118_pedal_noise.py',needles=('PEDAL NOISE PASS',))
test('Takes exported on Noire as a 24-bit WAV, stamped ahead','t119_noire_export.py',needles=('NOIRE EXPORT PASS',))
test('WAV lands on the phone page as an audio player','t120_phone_audio.py',needles=('PHONE AUDIO PASS',))
test('free play fingers the way a hand moves (not one finger for every key)','t121_free_fingers.py',needles=('FREE FINGERS PASS',))
test('resizing the window does not disturb the playing','t122_resize.py',needles=('RESIZE PASS',))
test('pausing ends the music like a player','t123_ending.py',needles=('ENDING PASS',))
test('which hand plays a key, learned from the library','t124_hands_apart.py',needles=('HANDS APART PASS',))
test('crowd-pleaser filter','t78_wow.py',needles=('errors []',))
test('backup round trip','t81_backup.py',needles=('hello','errors []'))
test('knows what you play','t82_livefind.py',needles=('"shown": true','loaded','errors []'))
test('no false recognition','t82_random.py',needles=('"shown": false','errors []'))
if '--quick' not in sys.argv:
    test('coach benchmark','t74_coach.py',needles=('MEAN new','errors []'))
    test('song identification','t75_ident.py',needles=('top1',))
    test('identification, other key','t75b_ident_transposed.py',needles=('top1',))
    test('coach: other key or octave','t85_transpose.py',needles=('TRANSPOSE PASS',))
    test('coach page, other key','t87_coach_key.py',needles=('COACHKEY PASS',))
    test('coach page, one hand an octave up','t88_coach_rh_octave.py',needles=('RHOCT PASS',))
    test('expression vs real pianists','t89_expr_human.py',args=['80'],needles=('EXPR PASS',))
    test('My Songs expression','t80_wishx.py',needles=('"grid": true','errors []'))
    test('press every button','t83_clickall.py',needles=('CLICKALL PASS',),timeout=1200)
print('\nALL GOOD' if ok else '\nSOMETHING FAILED')
sys.exit(0 if ok else 1)
