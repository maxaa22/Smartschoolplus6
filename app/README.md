# Smart School+ — новий інтерфейс для Smart School

* `www/` — сам застосунок (HTML/CSS/JS). Відкрийте `www/index.html` у браузері → «Подивитися демо».
* `android/` — Android-обгортка (WebView + нативні HTTP-запити без обмежень CORS).

## Як зібрати APK без компʼютера (GitHub)
1. Створіть репозиторій на github.com, завантажте туди вміст цієї папки (разом із `.github`).
2. Вкладка **Actions** → «Build APK» → Run workflow.
3. Через ~5 хв завантажте `SmartSchoolPlus-apk` з результатів запуску.

## Як зібрати в Android Studio
Скопіюйте `www` у `www-assets/www`, відкрийте папку `android`, Build → Build APK.
