# Piano Studio · بيانو

موقع وتطبيق لتعلّم البيانو والعزف والتسجيل: دروس، مكتبة معزوفات، استوديو بالميدي، محرر صوت وميدي ومونتاج، مدرب ذكي، وعزف أونلاين.

- `web/` ملفات الموقع الجاهزة (هي اللي ينزلها التطبيق كتحديث)
- `src/` ملفات المصدر، و`build.py` يجمعها في `web/index.html`
- `app/` تطبيق ويندوز (Electron) مع التحديث التلقائي من Releases

التحديث التلقائي: كل Release برقم إصدار أعلى (مثل `v1.1.1`) وفيه الملفات `index.html` و`bp.js` و`piano.js` و`peer.js` ينزل للتطبيق لحاله.

أصوات البيانو: Salamander Grand Piano (CC-BY 3.0, Alexander Holm).

النوتات الكاملة (scores.js) محوّلة من مكتبة musetrainer/library (MusicXML بحقوق عامة) عبر tools/build_scores.py.
