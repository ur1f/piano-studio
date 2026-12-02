import json,sys
sys.path.insert(0,'/home/claude/tools')
from conv import conv
D='/tmp/scores/mt/scores/'
L=[('minuet','مينويت صول (بيتزولد)','Bach_Minuet_in_G_Major_BWV_Anh._114.mxl',112),
('canon','كانون باخلبل (مبسطة)','Canon_in_D_easy.mxl',66),
('elise','من أجل إليزه','Fur_Elise_fingered.mxl',63),
('bach','مقدمة باخ في C، BWV 846','Prelude_I_in_C_major_BWV_846_-_Well_Tempered_Clavier_First_Book.mxl',66),
('gymno','جيمنوبيدي رقم 1 (ساتي)','Erik_Satie_-_Gymnopedie_No.1.mxl',72),
('moon1','سوناتا ضوء القمر، الحركة الأولى','Sonate_No._14_Moonlight_1st_Movement.mxl',54),
('chopin4','مقدمة شوبان في E الصغير، Op. 28 No. 4','Prlude_Opus_28_No._4_in_E_Minor__Chopin.mxl',60),
('waltzam','فالس شوبان في A الصغير، B. 150','Waltz_in_A_MinorChopin.mxl',120),
('k545','سوناتا موتسارت K. 545، الحركة الأولى','Sonata_No._16_1st_Movement_K._545.mxl',120),
('arab1','أرابيسك رقم 1 (ديبوسي)','Arabesque_L._66_No._1_in_E_Major.mxl',84),
('clair','ضوء القمر (ديبوسي)','Clair_de_Lune__Debussy.mxl',50),
('noct92','نوكتورن شوبان Op. 9 No. 2','Chopin_-_Nocturne_Op_9_No_2_E_Flat_Major.mxl',66),
('turca','روندو ألا توركا (موتسارت)','WA_Mozart_Marche_Turque_Turkish_March_fingered.mxl',120),
('moon3','سوناتا ضوء القمر، الحركة الثالثة','Sonate_No._14_Moonlight_3rd_Movement.mxl',150),
('gnoss1','نوسيين رقم 1 (ساتي)','Gnossienne_No._1.mxl',66),
('enter','The Entertainer (جوبلن)','The_Entertainer_-_Scott_Joplin_-_1902.mxl',80),
('maple','Maple Leaf Rag (جوبلن)','Maple_Leaf_Rag_Scott_Joplin.mxl',90),
('nocsharp','نوكتورن شوبان في C# الصغير (بعد وفاته)','Nocturne_in_C_sharp_Minor.mxl',60),
('pathe2','الباثيتيك، الحركة الثانية (بيتهوفن)','Sonate_No._8_Pathetique_2nd_Movement.mxl',52),
('liebes','حلم الحب رقم 3 (ليست)','Liebestraum_No._3_in_A_Major.mxl',60),
('greens','Greensleeves (مبسطة)','Greensleeves_for_Piano_easy_and_beautiful.mxl',80),
('bwv847','مقدمة باخ في C الصغير، BWV 847','Prelude_No._2_BWV_847_in_C_Minor.mxl',100),
('airg','آريا على وتر صول (باخ)','J._S._Bach_-_Air_on_the_G_String_Piano_arrangement.mxl',60),
('ode','نشيد الفرح (بيتهوفن)','Ode_to_Joy_Easy_variation.mxl',100),
]
out={}
for k,name,f,dflt in L:
    try:
        d=conv(D+f)
        hs={n[3] for n in d['n']}
        out[k]=dict(name=name,bpm=round(d['bpm'] or dflt),ts=d['ts'],meas=d['meas'],n=[[n[0],n[1],n[2],n[3]]+(n[4:5]) for n in d['n']],src=f)
        print(k,len(d['n']),d['bpm'],d['ts'],len(d['meas']),'hands',hs,'fing',d['fing'],'dur',round(d['n'][-1][1]),flush=True)
    except Exception as e: print('ERR',k,e,flush=True)
json.dump(out,open('/tmp/scores.json','w'),separators=(',',':'),ensure_ascii=False)
